package com.smarttravel.backend.features.itinerary.service;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.Duration;
import java.time.Instant;
import java.time.Clock;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.ArrayDeque;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeoutException;

@Component
final class GraphHopperRouting {
    private record Cached(OsrmRouting.Leg leg, Instant expires) {}
    private record RouteKey(String provider, String endpoint, String profile, String from, String to) {}
    private final String endpoint;
    private final String key;
    private final Clock clock;
    private final RoutingQuota quota;
    private final RestClient client;
    private final LinkedHashMap<RouteKey, Cached> cache = new LinkedHashMap<>(16, 0.75f, true);
    private final Map<RouteKey, CompletableFuture<OsrmRouting.Leg>> inFlight = new java.util.HashMap<>();
    private final ArrayDeque<RouteKey> waiting = new ArrayDeque<>();

    @org.springframework.beans.factory.annotation.Autowired
    GraphHopperRouting(@Value("${app.routing.graphhopper.endpoint:https://graphhopper.com/api/1}") String endpoint,
                      @Value("${app.routing.graphhopper.api-key:}") String key,
                      @Value("${app.routing.requests-per-minute:30}") int limit,
                      @Value("${app.routing.graphhopper.requests-per-day:450}") int daily,
                      @Value("${app.routing.graphhopper.min-interval-ms:1000}") long interval,
                      @Value("${app.routing.graphhopper.connect-timeout-ms:500}") int connectTimeout,
                      @Value("${app.routing.graphhopper.read-timeout-ms:800}") int readTimeout) {
        this(endpoint, key, limit, daily, interval, connectTimeout, readTimeout, Clock.systemUTC());
    }

    GraphHopperRouting(String endpoint, String key, int limit) {
        this(endpoint, key, limit, 450, 0, 500, 800, Clock.systemUTC());
    }

    GraphHopperRouting(String endpoint, String key, int limit, int daily, long interval,
                      int connectTimeout, int readTimeout, Clock clock) {
        this.endpoint = endpoint.replaceFirst("/+$", "");
        this.key = key.strip();
        this.clock = clock;
        quota = new RoutingQuota(clock, limit, daily, interval);
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofMillis(Math.max(1, connectTimeout)));
        factory.setReadTimeout(Duration.ofMillis(Math.max(1, readTimeout)));
        client = RestClient.builder().requestFactory(factory).build();
    }

    OsrmRouting.Leg directions(OsrmRouting.Point from, OsrmRouting.Point to, String transport, boolean allowNetwork) {
        return directions(from, to, transport, allowNetwork, enrichmentDeadline());
    }

    long enrichmentDeadline() { return System.nanoTime() + Duration.ofSeconds(8).toNanos(); }

    OsrmRouting.Leg directions(OsrmRouting.Point from, OsrmRouting.Point to, String transport,
                              boolean allowNetwork, long deadline) {
        if (key.isBlank() || !List.of("car", "taxi").contains(transport) || !valid(from) || !valid(to)) return null;
        var cacheKey = new RouteKey("graphhopper", endpoint, "car", from.coordinate(), to.coordinate());
        var hit = cached(cacheKey);
        if (hit != null) return new OsrmRouting.Leg(hit.meters(), hit.seconds(), hit.geometry(), "CACHE");
        if (!allowNetwork || deadline - System.nanoTime() <= 0 || Thread.currentThread().isInterrupted()) return null;
        var future = new CompletableFuture<OsrmRouting.Leg>();
        CompletableFuture<OsrmRouting.Leg> shared;
        synchronized (this) {
            hit = cached(cacheKey);
            if (hit != null) return cacheLeg(hit);
            shared = inFlight.putIfAbsent(cacheKey, future);
            if (shared == null) waiting.addLast(cacheKey);
        }
        if (shared != null) return awaitShared(shared, deadline);
        OsrmRouting.Leg result = null;
        try {
            if (!awaitAdmission(cacheKey, deadline)) return null;
            var uri = UriComponentsBuilder.fromUriString(endpoint + "/route").queryParam("key", key)
                    .build().encode().toUri();
            var response = client.post().uri(uri).contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("profile", "car", "points", List.of(
                            List.of(from.lon(), from.lat()), List.of(to.lon(), to.lat())),
                            "points_encoded", false, "elevation", false, "instructions", false))
                    .retrieve().toEntity(JsonNode.class);
            quota.response(response.getHeaders());
            result = parse(response.getBody());
            if (result != null) remember(cacheKey, result);
            return result;
        } catch (RestClientResponseException e) {
            if (e.getStatusCode().value() == 429 || e.getStatusCode().is5xxServerError()
                    || e.getStatusCode().value() == 401 || e.getStatusCode().value() == 403)
                quota.failed(e.getStatusCode().value(), e.getResponseHeaders());
            else quota.response(e.getResponseHeaders());
            return null;
        } catch (RestClientException | IllegalArgumentException e) {
            quota.failed(0, null);
            return null;
        } finally {
            future.complete(result);
            synchronized (this) {
                inFlight.remove(cacheKey);
                waiting.remove(cacheKey);
                notifyAll();
            }
        }
    }

    private static OsrmRouting.Leg parse(JsonNode body) {
        if (body == null || !body.path("paths").isArray() || body.path("paths").isEmpty()) return null;
        var path = body.path("paths").get(0);
        if (path.path("points_encoded").asBoolean(false)) return null;
        var geometry = path.path("points");
        var coordinates = geometry.path("coordinates");
        if (!"LineString".equals(geometry.path("type").asText()) || !coordinates.isArray()
                || coordinates.size() < 2 || coordinates.size() > 10_000) return null;
        for (var point : coordinates) {
            if (!point.isArray() || point.size() != 2 || !coordinate(point.get(0), 180)
                    || !coordinate(point.get(1), 90)) return null;
        }
        var meters = metric(path.path("distance"), 1);
        var seconds = metric(path.path("time"), 1000);
        if (meters == null || seconds == null) return null;
        return new OsrmRouting.Leg(meters, seconds, coordinates.toString(), "PROVIDER");
    }

    private static Integer metric(JsonNode value, int divisor) {
        if (!value.isNumber()) return null;
        double number = value.asDouble() / divisor;
        return Double.isFinite(number) && number >= 0 && number <= Integer.MAX_VALUE ? (int) Math.round(number) : null;
    }

    private static boolean coordinate(JsonNode value, int max) {
        return value.isNumber() && Double.isFinite(value.asDouble()) && Math.abs(value.asDouble()) <= max;
    }

    private static boolean valid(OsrmRouting.Point point) {
        return point != null && point.lat() != null && point.lon() != null
                && point.lat().abs().doubleValue() <= 90 && point.lon().abs().doubleValue() <= 180;
    }

    private synchronized OsrmRouting.Leg cached(RouteKey key) {
        var hit = cache.get(key);
        if (hit != null && hit.expires().isAfter(clock.instant())) return hit.leg();
        cache.remove(key);
        return null;
    }

    private synchronized void remember(RouteKey key, OsrmRouting.Leg leg) {
        cache.put(key, new Cached(leg, clock.instant().plus(Duration.ofHours(1))));
        if (cache.size() > 512) cache.pollFirstEntry();
    }

    private synchronized boolean awaitAdmission(RouteKey key, long deadline) {
        while (!Thread.currentThread().isInterrupted()) {
            long remaining = deadline - System.nanoTime();
            if (remaining <= 0) return false;
            if (key.equals(waiting.peekFirst())) {
                var admission = quota.acquire();
                if (admission.status() == RoutingQuota.Status.DENIED) return false;
                if (admission.status() == RoutingQuota.Status.ADMITTED) {
                    waiting.removeFirst();
                    notifyAll();
                    return true;
                }
                remaining = Math.min(remaining, admission.waitNanos());
            }
            try { TimeUnit.NANOSECONDS.timedWait(this, remaining); }
            catch (InterruptedException interrupted) {
                Thread.currentThread().interrupt();
                return false;
            }
        }
        return false;
    }

    private static OsrmRouting.Leg awaitShared(CompletableFuture<OsrmRouting.Leg> future, long deadline) {
        long remaining = deadline - System.nanoTime();
        if (remaining <= 0) return null;
        try {
            var result = future.get(remaining, TimeUnit.NANOSECONDS);
            return result == null ? null : cacheLeg(result);
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            return null;
        } catch (ExecutionException | TimeoutException unavailable) { return null; }
    }

    private static OsrmRouting.Leg cacheLeg(OsrmRouting.Leg leg) {
        return new OsrmRouting.Leg(leg.meters(), leg.seconds(), leg.geometry(), "CACHE");
    }
}
