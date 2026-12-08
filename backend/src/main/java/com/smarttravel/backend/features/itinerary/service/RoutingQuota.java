package com.smarttravel.backend.features.itinerary.service;

import org.springframework.http.HttpHeaders;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.ArrayDeque;

final class RoutingQuota {
    enum Status { ADMITTED, WAIT, DENIED }
    record Admission(Status status, long waitNanos) {}
    private final Clock clock;
    private final int perMinute;
    private final int perDay;
    private final long intervalMillis;
    private final ArrayDeque<Instant> attempts = new ArrayDeque<>();
    private LocalDate day;
    private int dailyAttempts;
    private int failures;
    private Instant nextCall = Instant.EPOCH;
    private Instant pausedUntil = Instant.EPOCH;
    private Instant remoteReset = Instant.EPOCH;
    private double remoteRemaining = Double.POSITIVE_INFINITY;

    RoutingQuota(Clock clock, int perMinute, int perDay, long intervalMillis) {
        this.clock = clock;
        this.perMinute = Math.max(0, perMinute);
        this.perDay = Math.max(0, perDay);
        this.intervalMillis = Math.max(0, intervalMillis);
    }

    synchronized boolean admit() {
        return acquire().status() == Status.ADMITTED;
    }

    synchronized Admission acquire() {
        var now = clock.instant();
        var today = LocalDate.ofInstant(now, ZoneOffset.UTC);
        if (!today.equals(day)) { day = today; dailyAttempts = 0; }
        if (!now.isBefore(remoteReset)) remoteRemaining = Double.POSITIVE_INFINITY;
        while (!attempts.isEmpty() && !attempts.getFirst().isAfter(now.minusSeconds(60))) attempts.removeFirst();
        if (now.isBefore(pausedUntil) || dailyAttempts >= perDay
                || attempts.size() >= perMinute || remoteRemaining < 1) return new Admission(Status.DENIED, 0);
        if (now.isBefore(nextCall)) return new Admission(Status.WAIT, Duration.between(now, nextCall).toNanos());
        attempts.addLast(now);
        dailyAttempts++;
        remoteRemaining--;
        nextCall = now.plusMillis(intervalMillis);
        return new Admission(Status.ADMITTED, 0);
    }

    synchronized void response(HttpHeaders headers) {
        failures = 0;
        observe(headers);
    }

    private void observe(HttpHeaders headers) {
        if (headers == null) return;
        var remaining = number(headers.getFirst("X-RateLimit-Remaining"));
        if (remaining == null) return;
        var cost = number(headers.getFirst("X-RateLimit-Credits"));
        double balance = Math.max(0, remaining - (cost == null ? 1 : Math.max(0, cost)));
        remoteRemaining = Math.min(remoteRemaining, balance);
        var reset = number(headers.getFirst("X-RateLimit-Reset"));
        var now = clock.instant();
        var until = reset == null ? LocalDate.ofInstant(now, ZoneOffset.UTC).plusDays(1)
                .atStartOfDay(ZoneOffset.UTC).toInstant() : now.plusSeconds((long) Math.ceil(Math.min(reset, 604800)));
        if (until.isAfter(remoteReset)) remoteReset = until;
    }

    synchronized void failed(int status, HttpHeaders headers) {
        observe(headers);
        var now = clock.instant();
        Instant until;
        if (status == 429) {
            until = retryAfter(headers == null ? null : headers.getFirst("Retry-After"), now);
            if (remoteRemaining < 1 && remoteReset.isAfter(until)) until = remoteReset;
        } else {
            failures = Math.min(failures + 1, 5);
            until = now.plusSeconds(status == 401 || status == 403 ? 60 : Math.min(60, 5L << (failures - 1)));
        }
        if (until.isAfter(pausedUntil)) pausedUntil = until;
    }

    private static Instant retryAfter(String value, Instant now) {
        if (value != null) {
            try { return now.plusSeconds(Math.max(1, Math.min(604800, Long.parseLong(value.strip())))); }
            catch (NumberFormatException ignored) {
                try {
                    var date = ZonedDateTime.parse(value, DateTimeFormatter.RFC_1123_DATE_TIME).toInstant();
                    if (date.isAfter(now)) return date;
                } catch (java.time.format.DateTimeParseException invalid) { return now.plusSeconds(60); }
            }
        }
        return now.plusSeconds(60);
    }

    private static Double number(String value) {
        if (value == null) return null;
        try {
            double number = Double.parseDouble(value);
            return Double.isFinite(number) && number >= 0 ? number : null;
        } catch (NumberFormatException ignored) { return null; }
    }
}
