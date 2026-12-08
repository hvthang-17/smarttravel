package com.smarttravel.backend.features.itinerary.service;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import static org.assertj.core.api.Assertions.assertThat;

class RoutingQuotaTest {
    @Test void intervalWaitIsDistinctFromExhaustedBudgetAndDoesNotConsumeQuota() {
        var time = new Time(); var quota = new RoutingQuota(time,30,2,1000);
        assertThat(quota.acquire().status()).isEqualTo(RoutingQuota.Status.ADMITTED);
        for (int i=0;i<8;i++) {
            var pending = quota.acquire();
            assertThat(pending.status()).isEqualTo(RoutingQuota.Status.WAIT);
            assertThat(pending.waitNanos()).isEqualTo(1_000_000_000L);
        }
        time.advance(1);
        assertThat(quota.acquire().status()).isEqualTo(RoutingQuota.Status.ADMITTED);
        assertThat(quota.acquire().status()).isEqualTo(RoutingQuota.Status.DENIED);
    }
    static final class Time extends Clock {
        private Instant now = Instant.parse("2026-12-08T12:00:00Z");
        void advance(long seconds) { now = now.plusSeconds(seconds); }
        @Override public Instant instant() { return now; }
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
    }
    @Test void dailyLimitAndUtcResetDoNotResetMinuteOrSpacing() {
        var time = new Time(); var quota = new RoutingQuota(time,30,2,1000);
        assertThat(quota.admit()).isTrue(); assertThat(quota.admit()).isFalse();
        time.advance(1); assertThat(quota.admit()).isTrue();
        time.advance(60); assertThat(quota.admit()).isFalse();
        time.advance(86400); assertThat(quota.admit()).isTrue();
    }
    @Test void minuteLimitIsSlidingNotCalendarBucket() {
        var time = new Time(); var quota = new RoutingQuota(time,2,100,0);
        assertThat(quota.admit()).isTrue();
        time.advance(59); assertThat(quota.admit()).isTrue(); assertThat(quota.admit()).isFalse();
        time.advance(1); assertThat(quota.admit()).isTrue(); assertThat(quota.admit()).isFalse();
    }
    @Test void zeroDailyAndMinuteQuotaDisableNetwork() {
        assertThat(new RoutingQuota(new Time(),0,5,0).admit()).isFalse();
        assertThat(new RoutingQuota(new Time(),5,0,0).admit()).isFalse();
    }
    @Test void retryAfterSecondsAndHttpDateAreRespected() {
        var time = new Time(); var quota = new RoutingQuota(time,30,100,0);
        var headers = new HttpHeaders(); headers.set("Retry-After","120");
        quota.failed(429,headers); time.advance(119); assertThat(quota.admit()).isFalse();
        time.advance(1); assertThat(quota.admit()).isTrue();
        headers.set("Retry-After",DateTimeFormatter.RFC_1123_DATE_TIME.format(time.instant().plusSeconds(180).atZone(ZoneOffset.UTC)));
        quota.failed(429,headers); time.advance(179); assertThat(quota.admit()).isFalse();
        time.advance(1); assertThat(quota.admit()).isTrue();
    }
    @Test void invalidRetryAfterFallsBackAndTimeoutBackoffGrows() {
        var time = new Time(); var quota = new RoutingQuota(time,30,100,0);
        var headers = new HttpHeaders(); headers.set("Retry-After","invalid");
        quota.failed(429,headers); time.advance(59); assertThat(quota.admit()).isFalse();
        time.advance(1); assertThat(quota.admit()).isTrue();
        quota.failed(0,null); time.advance(4); assertThat(quota.admit()).isFalse();
        time.advance(1); assertThat(quota.admit()).isTrue();
        quota.failed(503,null); time.advance(9); assertThat(quota.admit()).isFalse();
        time.advance(1); assertThat(quota.admit()).isTrue();
        quota.response(new HttpHeaders()); quota.failed(0,null); time.advance(5); assertThat(quota.admit()).isTrue();
    }
    @Test void remainingIsBeforeCostAndResetControlsNextAttempt() {
        var time = new Time(); var quota = new RoutingQuota(time,30,100,0);
        var headers = new HttpHeaders();
        headers.set("X-RateLimit-Remaining","1"); headers.set("X-RateLimit-Credits","1"); headers.set("X-RateLimit-Reset","180");
        quota.response(headers); assertThat(quota.admit()).isFalse();
        time.advance(179); assertThat(quota.admit()).isFalse();
        time.advance(1); assertThat(quota.admit()).isTrue();
    }
    @Test void lateHeadersCannotIncreaseKnownRemainingBalance() {
        var time = new Time(); var quota = new RoutingQuota(time,30,100,0);
        var headers = new HttpHeaders(); headers.set("X-RateLimit-Remaining","2"); headers.set("X-RateLimit-Reset","180");
        quota.response(headers); assertThat(quota.admit()).isTrue();
        headers.set("X-RateLimit-Remaining","50"); quota.response(headers);
        assertThat(quota.admit()).isFalse();
    }
    @Test void concurrentRequestsCannotOverspendDailyLimit() throws Exception {
        var quota = new RoutingQuota(Clock.systemUTC(),100,5,0);
        var accepted = new AtomicInteger();
        try (var pool = Executors.newFixedThreadPool(12)) {
            var jobs = new java.util.ArrayList<Future<?>>();
            for (int i=0;i<100;i++) jobs.add(pool.submit(() -> { if (quota.admit()) accepted.incrementAndGet(); }));
            for (var job:jobs) job.get(3,TimeUnit.SECONDS);
        }
        assertThat(accepted).hasValue(5);
    }

    @Test void malformedQuotaHeadersDoNotThrowOrDisableLocalDailyBudget() {
        for(String invalid:java.util.List.of("bad","NaN","Infinity","-1")) {
            var quota=new RoutingQuota(new Time(),30,1,0);
            var headers=new HttpHeaders(); headers.set("X-RateLimit-Remaining",invalid);
            headers.set("X-RateLimit-Credits",invalid); headers.set("X-RateLimit-Reset",invalid);
            quota.response(headers);
            assertThat(quota.admit()).isTrue(); assertThat(quota.admit()).isFalse();
        }
    }

    @Test void exhaustedQuotaWithoutResetHeaderWaitsUntilNextUtcDay() {
        var time=new Time(); var quota=new RoutingQuota(time,30,100,0);
        var headers=new HttpHeaders(); headers.set("X-RateLimit-Remaining","0");
        quota.response(headers); time.advance(43199); assertThat(quota.admit()).isFalse();
        time.advance(1); assertThat(quota.admit()).isTrue();
    }
}
