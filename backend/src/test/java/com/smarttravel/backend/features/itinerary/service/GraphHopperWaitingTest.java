package com.smarttravel.backend.features.itinerary.service;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.*;
import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import static org.assertj.core.api.Assertions.*;

class GraphHopperWaitingTest {
    private HttpServer server;
    private ExecutorService handlers;
    private final AtomicInteger calls = new AtomicInteger();
    private final List<Long> arrivals = new CopyOnWriteArrayList<>();
    private volatile CountDownLatch entered;
    private volatile CountDownLatch release;
    private volatile int status = 200;
    private final OsrmRouting.Point origin = point(0);

    private static OsrmRouting.Point point(int index) {
        return new OsrmRouting.Point(new BigDecimal("16.05"), new BigDecimal("108.20").add(BigDecimal.valueOf(index, 3)));
    }

    @BeforeEach void start() throws Exception {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        handlers = Executors.newCachedThreadPool();
        server.setExecutor(handlers);
        server.createContext("/route", exchange -> {
            try (exchange) {
                calls.incrementAndGet(); arrivals.add(System.nanoTime());
                exchange.getRequestBody().readAllBytes();
                if (entered != null) {
                    entered.countDown();
                    try { release.await(2, TimeUnit.SECONDS); }
                    catch (InterruptedException error) { Thread.currentThread().interrupt(); }
                }
                byte[] bytes = """
                    {"paths":[{"distance":1000,"time":1000,"points_encoded":false,
                    "points":{"type":"LineString","coordinates":[[108.20,16.05],[108.21,16.05]]}}]}
                    """.getBytes(java.nio.charset.StandardCharsets.UTF_8);
                exchange.getResponseHeaders().set("Content-Type", "application/json");
                exchange.sendResponseHeaders(status, bytes.length);
                exchange.getResponseBody().write(bytes);
            }
        });
        server.start();
    }

    @AfterEach void stop() {
        if (release != null) release.countDown();
        server.stop(0); handlers.shutdownNow();
    }

    private GraphHopperRouting routing(int daily, long spacing) {
        return new GraphHopperRouting("http://127.0.0.1:" + server.getAddress().getPort(), "test", 30,
                daily, spacing, 500, 1500, Clock.systemUTC());
    }

    @Test void eightColdLegsWaitForDefaultSpacingWithinOneEnrichmentBudget() {
        var graph = routing(450, 1000);
        var facade = new OsrmRouting("", "", "", "", 30, "graphhopper", graph);
        var routes = new RecommendationRoutes(facade, "car");
        for (int index = 1; index <= 8; index++) {
            assertThat(routes.enrich(origin, point(index))).as("leg %s", index).isTrue();
            assertThat(routes.leg(origin, point(index)).source()).isEqualTo("PROVIDER");
        }
        assertThat(calls).hasValue(8);
        assertThat(arrivals.getLast() - arrivals.getFirst()).isGreaterThan(TimeUnit.SECONDS.toNanos(6));
    }

    @Test void tripsShareGlobalRateLimitAndDoNotOverspendDailyQuota() throws Exception {
        var graph = routing(4, 100);
        try (var pool = Executors.newFixedThreadPool(8)) {
            var jobs = new ArrayList<Future<OsrmRouting.Leg>>();
            long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(3);
            for (int index=1; index<=8; index++) {
                var end = point(index);
                jobs.add(pool.submit(() -> graph.directions(origin, end, "car", true, deadline)));
            }
            int received = 0;
            for (var job : jobs) if (job.get(4, TimeUnit.SECONDS) != null) received++;
            assertThat(received).isEqualTo(4);
        }
        assertThat(calls).hasValue(4);
        assertThat(arrivals.getLast() - arrivals.getFirst()).isGreaterThan(TimeUnit.MILLISECONDS.toNanos(250));
    }

    @Test void identicalInFlightLegReturnsSharedCacheResultWithoutSecondRequest() throws Exception {
        var graph = routing(450, 1000);
        entered = new CountDownLatch(1); release = new CountDownLatch(1);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(() -> graph.directions(origin, point(1), "car", true));
            assertThat(entered.await(1, TimeUnit.SECONDS)).isTrue();
            var second = pool.submit(() -> graph.directions(origin, point(1), "taxi", true));
            try {
                assertThatThrownBy(() -> second.get(40, TimeUnit.MILLISECONDS)).isInstanceOf(TimeoutException.class);
            } finally { release.countDown(); }
            assertThat(first.get(2, TimeUnit.SECONDS).source()).isEqualTo("PROVIDER");
            assertThat(second.get(2, TimeUnit.SECONDS).source()).isEqualTo("CACHE");
        }
        assertThat(calls).hasValue(1);
    }

    @Test void expiredBudgetDoesNotCallAndDoesNotBlockLaterTripsOrCachedReads() {
        var graph = routing(450, 1000);
        assertThat(graph.directions(origin, point(1), "car", true)).isNotNull();
        long start = System.nanoTime();
        assertThat(graph.directions(origin, point(2), "car", true, start + TimeUnit.MILLISECONDS.toNanos(30))).isNull();
        assertThat(System.nanoTime() - start).isLessThan(TimeUnit.MILLISECONDS.toNanos(500));
        assertThat(graph.directions(origin, point(1), "car", false, 0).source()).isEqualTo("CACHE");
        assertThat(graph.directions(origin, point(2), "car", true)).isNotNull();
        assertThat(calls).hasValue(2);
    }

    @Test void waitingCallerCanBeInterruptedWithoutConsumingQuota() throws Exception {
        var graph = routing(2, 1000);
        assertThat(graph.directions(origin, point(1), "car", true)).isNotNull();
        var done = new CompletableFuture<Boolean>();
        var thread = new Thread(() -> {
            var result = graph.directions(origin, point(2), "car", true);
            done.complete(result == null && Thread.currentThread().isInterrupted());
        });
        thread.start(); thread.interrupt();
        assertThat(done.get(1, TimeUnit.SECONDS)).isTrue();
        assertThat(graph.directions(origin, point(3), "car", true)).isNotNull();
        assertThat(calls).hasValue(2);
    }

    @Test void sharedFailureIsNotRetriedByWaitingCaller() throws Exception {
        status = 503;
        var graph = routing(450, 1000);
        entered = new CountDownLatch(1); release = new CountDownLatch(1);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(() -> graph.directions(origin, point(1), "car", true));
            assertThat(entered.await(1, TimeUnit.SECONDS)).isTrue();
            var second = pool.submit(() -> graph.directions(origin, point(1), "car", true));
            try {
                assertThatThrownBy(() -> second.get(40, TimeUnit.MILLISECONDS)).isInstanceOf(TimeoutException.class);
            } finally { release.countDown(); }
            assertThat(first.get(2, TimeUnit.SECONDS)).isNull();
            assertThat(second.get(2, TimeUnit.SECONDS)).isNull();
        }
        assertThat(calls).hasValue(1);
    }
}
