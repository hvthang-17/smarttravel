package com.smarttravel.backend.features.itinerary.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttravel.backend.TestDatabaseGuard;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.test.context.*;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@ContextConfiguration(initializers = TestDatabaseGuard.class)
class ActivityEditConcurrencyTest {
    @Autowired TestRestTemplate http;
    @Autowired ObjectMapper json;
    @MockitoSpyBean OsrmRouting routing;

    private record Fixture(String token, JsonNode trip) {}

    private ResponseEntity<String> call(String token, HttpMethod method, String path, Object body) {
        var headers = new HttpHeaders(); if (token != null) headers.setBearerAuth(token);
        return http.exchange("/api/v1" + path, method, new HttpEntity<>(body, headers), String.class);
    }

    private Fixture fixture() throws Exception {
        var registered = call(null, HttpMethod.POST, "/auth/register", Map.of("email", "edit-" + UUID.randomUUID() + "@example.test",
                "password", "StrongPass123!", "fullName", "Edit traveler"));
        assertTrue(registered.getStatusCode().is2xxSuccessful(), registered::getBody);
        String token = json.readTree(registered.getBody()).path("data").path("token").asText();
        String date = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).plusDays(10).toString();
        var generated = call(token, HttpMethod.POST, "/itineraries/generate", Map.of(
                "title", "Edit route", "startDate", date, "endDate", date, "pace", "balanced",
                "travelersCount", 1, "maxBudgetVnd", 5_000_000, "originLatitude", 16.05, "originLongitude", 108.2));
        assertEquals(200, generated.getStatusCode().value(), generated::getBody);
        return new Fixture(token, json.readTree(generated.getBody()).path("data"));
    }

    @Test void slowRoutingDoesNotBlockRenameAndCannotOverwriteItsNewVersion() throws Exception {
        var fixture = fixture(); long id = fixture.trip().path("id").asLong();
        var entered = new CountDownLatch(1); var release = new CountDownLatch(1);
        var first = new AtomicBoolean(true);
        doAnswer(invocation -> {
            assertFalse(TransactionSynchronizationManager.isActualTransactionActive());
            if (first.getAndSet(false)) {
                entered.countDown(); assertTrue(release.await(15, TimeUnit.SECONDS));
            }
            return null;
        }).when(routing).directions(any(), any(), anyString(), anyBoolean(), anyLong());
        var executor = Executors.newFixedThreadPool(2);
        try {
            var edit = executor.submit(() -> call(fixture.token(), HttpMethod.PUT, "/itineraries/" + id + "/activities",
                    Map.of("version", fixture.trip().path("version").asInt(), "days", List.of(), "recalculateAll", true)));
            assertTrue(entered.await(10, TimeUnit.SECONDS));
            var rename = executor.submit(() -> call(fixture.token(), HttpMethod.PUT, "/itineraries/" + id + "/title",
                    Map.of("title", "Concurrent name")));
            var renamed = rename.get(5, TimeUnit.SECONDS);
            assertEquals(200, renamed.getStatusCode().value(), renamed::getBody);
            release.countDown();
            var edited = edit.get(10, TimeUnit.SECONDS);
            assertEquals(409, edited.getStatusCode().value(), edited::getBody);
            assertTrue(edited.getBody().contains("ITINERARY_VERSION_CONFLICT"));
            var stored = json.readTree(call(fixture.token(), HttpMethod.GET, "/itineraries/" + id, null).getBody()).path("data");
            assertEquals("Concurrent name", stored.path("title").asText());
            assertEquals(fixture.trip().path("days"), stored.path("days"));
        } finally { release.countDown(); executor.shutdownNow(); reset(routing); }
    }

    @Test void computedRoutesAreSavedWithoutMakingNetworkCallsInTheWriteTransaction() throws Exception {
        var fixture = fixture(); long id = fixture.trip().path("id").asLong();
        doAnswer(invocation -> {
            assertFalse(TransactionSynchronizationManager.isActualTransactionActive());
            return new OsrmRouting.Leg(321, 123, "[[108.2,16.05],[108.21,16.06]]", "PROVIDER");
        }).when(routing).directions(any(), any(), anyString(), anyBoolean(), anyLong());
        try {
            var response = call(fixture.token(), HttpMethod.PUT, "/itineraries/" + id + "/activities",
                    Map.of("version", fixture.trip().path("version").asInt(), "days", List.of(), "recalculateAll", true));
            assertEquals(200, response.getStatusCode().value(), response::getBody);
            var updated = json.readTree(response.getBody()).path("data");
            assertTrue(updated.path("version").asInt() > fixture.trip().path("version").asInt());
            for (var day : updated.path("days")) {
                for (var item : day.path("items")) {
                    assertEquals("PROVIDER", item.path("routeSource").asText());
                    assertEquals(0.321, item.path("travelDistanceKm").asDouble(), 0.00001);
                }
            }
        } finally { reset(routing); }
    }
}
