package com.smarttravel.backend.features.itinerary.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.*;
import java.util.concurrent.*;
import org.springframework.http.HttpHeaders;
import static org.assertj.core.api.Assertions.assertThat;

class GraphHopperRoutingTest {
    private static final String RESPONSE = """
        {"paths":[{"distance":1240.6,"time":152600,"points_encoded":false,
        "points":{"type":"LineString","coordinates":[[108.2,16.05],[108.23,16.06]]}}]}
        """;
    private final AtomicInteger calls = new AtomicInteger();
    private final AtomicInteger status = new AtomicInteger(200);
    private final AtomicReference<String> response = new AtomicReference<>(RESPONSE);
    private final AtomicReference<JsonNode> request = new AtomicReference<>();
    private final AtomicReference<String> query = new AtomicReference<>();
    private final AtomicReference<String> method = new AtomicReference<>();
    private HttpServer server;
    private final AtomicReference<HttpHeaders> headers = new AtomicReference<>(new HttpHeaders());
    private volatile CountDownLatch entered;
    private volatile CountDownLatch release;
    private final OsrmRouting.Point from = new OsrmRouting.Point(new BigDecimal("16.05"), new BigDecimal("108.2"));
    private final OsrmRouting.Point to = new OsrmRouting.Point(new BigDecimal("16.06"), new BigDecimal("108.23"));

    @BeforeEach void start() throws Exception {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/route", exchange -> {
            try (exchange) {
                calls.incrementAndGet();
                method.set(exchange.getRequestMethod());
                query.set(exchange.getRequestURI().getRawQuery());
                request.set(new ObjectMapper().readTree(exchange.getRequestBody()));
                var bytes = response.get().getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().set("Content-Type", "application/json");
                headers.get().forEach((name, values) -> exchange.getResponseHeaders().put(name, values));
                exchange.sendResponseHeaders(status.get(), bytes.length);
                if (entered != null) {
                    entered.countDown();
                    try { release.await(3, TimeUnit.SECONDS); }
                    catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                }
                exchange.getResponseBody().write(bytes);
            }
        });
        server.start();
    }
    @AfterEach void stop() { server.stop(0); }
    private GraphHopperRouting adapter(String key, int limit) {
        return new GraphHopperRouting("http://127.0.0.1:" + server.getAddress().getPort(), key, limit);
    }

    @Test void convertsMetricsAndGeometryAndCachesSameCarTaxiRouteWithoutNetwork() {
        var routing = adapter("test-secret", 30);
        var leg = routing.directions(from, to, "car", true);
        assertThat(leg).isEqualTo(new OsrmRouting.Leg(1241,153,"[[108.2,16.05],[108.23,16.06]]","PROVIDER"));
        assertThat(method.get()).isEqualTo("POST");
        assertThat(query.get()).isEqualTo("key=test-secret");
        assertThat(request.get().path("profile").asText()).isEqualTo("car");
        assertThat(request.get().path("points").get(0).get(0).asDouble()).isEqualTo(108.2);
        assertThat(request.get().path("points").get(0).get(1).asDouble()).isEqualTo(16.05);
        assertThat(request.get().path("points_encoded").asBoolean()).isFalse();
        assertThat(request.get().toString()).doesNotContain("test-secret");
        assertThat(routing.directions(from,to,"taxi",false).source()).isEqualTo("CACHE");
        assertThat(routing.directions(to,from,"car",false)).isNull();
        assertThat(calls).hasValue(1);
    }

    @Test void missingKeyUnsupportedTransportAndZeroLimitNeverCallProvider() {
        assertThat(adapter("",30).directions(from,to,"car",true)).isNull();
        var routing = adapter("test",30);
        for (String transport : List.of("walking","motorbike","unspecified"))
            assertThat(routing.directions(from,to,transport,true)).isNull();
        assertThat(adapter("test",0).directions(from,to,"car",true)).isNull();
        assertThat(routing.directions(null,to,"car",true)).isNull();
        assertThat(calls).hasValue(0);
    }

    @Test void rejectsMalformedMetricsGeometryAndProviderErrors() {
        var routing = adapter("test",30);
        for (String invalid : List.of("{}", "{\"paths\":[]}", RESPONSE.replace("1240.6","-1"),
                RESPONSE.replace("152600","null"), RESPONSE.replace("152600","2147483648000"),
                RESPONSE.replace("108.23","200"), RESPONSE.replace("LineString","Point"),
                RESPONSE.replace("false","true"), RESPONSE.replace("152600","\"152600\""))) {
            response.set(invalid);
            assertThat(routing.directions(from,to,"car",true)).isNull();
        }
        response.set("not json");
        assertThat(routing.directions(from,to,"car",true)).isNull();
    }

    @Test void quotaAnd429KeepCachedRouteAndStopNewCalls() {
        var routing = adapter("test",1);
        assertThat(routing.directions(from,to,"car",true)).isNotNull();
        assertThat(routing.directions(to,from,"car",true)).isNull();
        assertThat(routing.directions(from,to,"car",true).source()).isEqualTo("CACHE");
        routing = adapter("test",30);
        status.set(429);
        assertThat(routing.directions(from,to,"car",true)).isNull();
        assertThat(routing.directions(to,from,"car",true)).isNull();
        assertThat(calls).hasValue(2);
    }

    @Test void facadeSelectsGraphHopperAndDoesNotCallOsrmMatrix() {
        String base = "http://127.0.0.1:" + server.getAddress().getPort();
        var routing = new OsrmRouting(base,base,base,"osrm-token",30,"graphhopper",adapter("gh-test",30));
        assertThat(routing.directions(from,to,"car",true).source()).isEqualTo("PROVIDER");
        assertThat(query.get()).isEqualTo("key=gh-test");
        assertThat(routing.matrix(List.of(from,to),"car")).isNull();
        assertThat(routing.directions(from,to,"motorbike",true)).isNull();
        assertThat(calls).hasValue(1);
    }

    private GraphHopperRouting configured(RoutingQuotaTest.Time time, int daily, long interval, int timeout) {
        return new GraphHopperRouting("http://127.0.0.1:" + server.getAddress().getPort(),"test",30,daily,interval,500,timeout,time);
    }

    @Test void cacheSurvivesDailyQuotaButExpiresAndUsesNormalizedDirectedCoordinates() {
        var time = new RoutingQuotaTest.Time(); var routing = configured(time,1,0,800);
        assertThat(routing.directions(from,to,"car",true)).isNotNull();
        var sameFrom = new OsrmRouting.Point(new BigDecimal("16.0500"),new BigDecimal("108.2000"));
        assertThat(routing.directions(sameFrom,to,"taxi",false).source()).isEqualTo("CACHE");
        assertThat(routing.directions(to,from,"car",true)).isNull();
        time.advance(3601);
        assertThat(routing.directions(from,to,"car",true)).isNull();
        time.advance(86400);
        assertThat(routing.directions(from,to,"car",true).source()).isEqualTo("PROVIDER");
        assertThat(calls).hasValue(2);
    }

    @Test void serverDailyExhaustionStopsRequestsUntilResetWithoutDiscardingCache() {
        var time = new RoutingQuotaTest.Time(); var routing = configured(time,450,0,800);
        headers.get().set("X-RateLimit-Remaining","1"); headers.get().set("X-RateLimit-Credits","1");
        headers.get().set("X-RateLimit-Reset","180");
        assertThat(routing.directions(from,to,"car",true)).isNotNull();
        assertThat(routing.directions(to,from,"car",true)).isNull();
        assertThat(routing.directions(from,to,"car",true).source()).isEqualTo("CACHE");
        time.advance(180);
        assertThat(routing.directions(to,from,"car",true)).isNotNull();
        assertThat(calls).hasValue(2);
    }

    @Test void requestSpacingAndRetryAfterAreAppliedToDifferentEdges() {
        var time = new RoutingQuotaTest.Time(); var routing = configured(time,450,1000,800);
        assertThat(routing.directions(from,to,"car",true)).isNotNull();
        assertThat(routing.directions(to,from,"car",true,System.nanoTime()+TimeUnit.MILLISECONDS.toNanos(30))).isNull();
        time.advance(1); status.set(429); headers.get().set("Retry-After","120");
        assertThat(routing.directions(to,from,"car",true)).isNull();
        time.advance(119); status.set(200);
        assertThat(routing.directions(to,from,"car",true)).isNull();
        assertThat(routing.directions(from,to,"car",true).source()).isEqualTo("CACHE");
        time.advance(1); assertThat(routing.directions(to,from,"car",true)).isNotNull();
        assertThat(calls).hasValue(3);
    }

    @Test void concurrentIdenticalMissDoesNotSendDuplicateAndReturnsCacheAfterCompletion() throws Exception {
        var routing = adapter("test",30); entered = new CountDownLatch(1); release = new CountDownLatch(1);
        try (var pool = Executors.newSingleThreadExecutor()) {
            var first = pool.submit(() -> routing.directions(from,to,"car",true));
            try {
                assertThat(entered.await(2,TimeUnit.SECONDS)).isTrue();
                assertThat(routing.directions(from,to,"taxi",true,System.nanoTime()+TimeUnit.MILLISECONDS.toNanos(30))).isNull();
            } finally { release.countDown(); }
            assertThat(first.get(2,TimeUnit.SECONDS)).isNotNull();
        }
        assertThat(routing.directions(from,to,"car",true).source()).isEqualTo("CACHE");
        assertThat(calls).hasValue(1);
    }

    @Test void bodyTimeoutReturnsFallbackAndBacksOffWithoutImmediateRetry() throws Exception {
        var time = new RoutingQuotaTest.Time(); var routing = configured(time,450,0,50);
        entered = new CountDownLatch(1); release = new CountDownLatch(1);
        try {
            assertThat(routing.directions(from,to,"car",true)).isNull();
            assertThat(entered.await(1,TimeUnit.SECONDS)).isTrue();
            assertThat(routing.directions(to,from,"car",true)).isNull();
            assertThat(calls).hasValue(1);
        } finally { release.countDown(); }
    }

    @ParameterizedTest
    @ValueSource(ints={401,403,500,502,503})
    void authorizationAndServerFailuresKeepCacheAndRecoverAfterCooldown(int error) {
        var time=new RoutingQuotaTest.Time(); var routing=configured(time,450,0,800);
        assertThat(routing.directions(from,to,"car",true)).isNotNull();
        status.set(error); assertThat(routing.directions(to,from,"car",true)).isNull();
        assertThat(routing.directions(from,to,"car",true).source()).isEqualTo("CACHE");
        assertThat(routing.directions(to,from,"car",true)).isNull();
        assertThat(calls).hasValue(2);
        time.advance(60); status.set(200);
        assertThat(routing.directions(to,from,"car",true).source()).isEqualTo("PROVIDER");
        assertThat(calls).hasValue(3);
    }

    @Test void connectionRefusalFallsBackWithoutThrowingOrRetrying() {
        String endpoint="http://127.0.0.1:"+server.getAddress().getPort(); server.stop(0);
        var routing=new GraphHopperRouting(endpoint,"test",30);
        assertThat(routing.directions(from,to,"car",true)).isNull();
        assertThat(routing.directions(to,from,"car",true)).isNull();
        assertThat(calls).hasValue(0);
    }

    @Test void invalidResponseIsNotCachedAndBoundarySizedGeometryAndZeroMetricsAreAccepted() {
        var routing=adapter("test",30);
        for(String invalid:List.of("{\"paths\":[null]}",RESPONSE.replace("1240.6","1e400"),
                RESPONSE.replace("152600","-1"),RESPONSE.replace("[[108.2,16.05],[108.23,16.06]]","[[108.2,16.05]]"),
                RESPONSE.replace("[[108.2,16.05],[108.23,16.06]]","["+"[108.2,16.05],".repeat(10000)+"[108.23,16.06]]"))) {
            response.set(invalid); assertThat(routing.directions(from,to,"car",true)).isNull();
            assertThat(routing.directions(from,to,"car",false)).isNull();
        }
        response.set(RESPONSE.replace("1240.6","0").replace("152600","0")
                .replace("[[108.2,16.05],[108.23,16.06]]","["+"[108.2,16.05],".repeat(9999)+"[108.23,16.06]]"));
        var result=routing.directions(from,to,"car",true);
        assertThat(result).isNotNull(); assertThat(result.meters()).isZero(); assertThat(result.seconds()).isZero();
        assertThat(routing.directions(from,to,"car",false).source()).isEqualTo("CACHE");
    }

    @Test void lruEvictsLeastRecentlyUsedLegAtCapacityWithoutCallingForCacheReads() {
        headers.get().set("Connection","close");
        String endpoint="http://127.0.0.1:"+server.getAddress().getPort();
        var routing=new GraphHopperRouting(endpoint,"test",10000,10000,0,500,800,new RoutingQuotaTest.Time());
        var points=new java.util.ArrayList<OsrmRouting.Point>();
        for(int index=0;index<513;index++) points.add(new OsrmRouting.Point(to.lat(),to.lon().add(BigDecimal.valueOf(index,4))));
        for(int index=0;index<512;index++) assertThat(routing.directions(from,points.get(index),"car",true)).isNotNull();
        assertThat(routing.directions(from,points.getFirst(),"taxi",false).source()).isEqualTo("CACHE");
        assertThat(routing.directions(from,points.getLast(),"car",true)).isNotNull();
        assertThat(routing.directions(from,points.get(1),"car",false)).isNull();
        assertThat(routing.directions(from,points.getFirst(),"car",false).source()).isEqualTo("CACHE");
        assertThat(calls).hasValue(513);
    }
}
