package com.smarttravel.backend.features.itinerary.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttravel.backend.TestDatabaseGuard;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.*;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.concurrent.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@ContextConfiguration(initializers = TestDatabaseGuard.class)
class GenerationConcurrencyTest {
    @Autowired TestRestTemplate http;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate db;
    @MockitoSpyBean RecommendationPlanner planner;
    @MockitoSpyBean com.smarttravel.backend.features.destination.repository.DestinationRepository destinations;

    private String login() throws Exception {
        String email = "parallel-" + UUID.randomUUID() + "@example.test";
        var body = Map.of("email", email, "password", "StrongPass123!", "fullName", "Parallel traveler");
        var response = http.postForEntity("/api/v1/auth/register", body, String.class);
        assertTrue(response.getStatusCode().is2xxSuccessful(), response::getBody);
        return json.readTree(response.getBody()).path("data").path("token").asText();
    }

    private ResponseEntity<String> call(String token, HttpMethod method, String path, Object body) {
        var headers = new HttpHeaders(); headers.setBearerAuth(token);
        return http.exchange("/api/v1" + path, method, new HttpEntity<>(body, headers), String.class);
    }

    private Map<String, Object> input(String key) {
        String date = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).plusDays(10).toString();
        return Map.of("title", "Parallel plan", "startDate", date, "endDate", date,
                "travelersCount", 1, "maxBudgetVnd", 5_000_000, "pace", "balanced", "generationKey", key);
    }

    @Test void routingDoesNotHoldTransactionOrUserLockAndConcurrentReplayCreatesOneTrip() throws Exception {
        String token = login(), key = UUID.randomUUID().toString();
        var entered = new CountDownLatch(2); var release = new CountDownLatch(1);
        doAnswer(invocation -> {
            assertFalse(TransactionSynchronizationManager.isActualTransactionActive());
            assertTrue(((List<?>) invocation.getArgument(1)).size() <= 240);
            entered.countDown();
            assertTrue(release.await(15, TimeUnit.SECONDS));
            return invocation.callRealMethod();
        }).when(planner).plan(any(), anyList(), anyList(), anyList(), anySet(), anyList());
        var executor = Executors.newFixedThreadPool(2);
        try {
            var first = executor.submit(() -> call(token, HttpMethod.POST, "/itineraries/generate", input(key)));
            var second = executor.submit(() -> call(token, HttpMethod.POST, "/itineraries/generate", input(key)));
            assertTrue(entered.await(10, TimeUnit.SECONDS));
            long destination = db.queryForObject("select min(id) from destinations where status='ACTIVE'", Long.class);
            assertEquals(200, call(token, HttpMethod.PUT, "/favorites/" + destination, null).getStatusCode().value());
            release.countDown();
            var a = first.get(20, TimeUnit.SECONDS); var b = second.get(20, TimeUnit.SECONDS);
            assertEquals(200, a.getStatusCode().value(), a::getBody);
            assertEquals(200, b.getStatusCode().value(), b::getBody);
            assertEquals(json.readTree(a.getBody()).path("data").path("id"), json.readTree(b.getBody()).path("data").path("id"));
            assertEquals(1, db.queryForObject("select count(*) from itineraries where generation_key=?", Integer.class, key));
        } finally {
            release.countDown(); executor.shutdownNow(); reset(planner);
        }
    }

    @Test void catalogChangeDuringPlanningRejectsTheSnapshotWithoutSavingIt() throws Exception {
        String token = login(), key = UUID.randomUUID().toString();
        long id = db.queryForObject("select min(id) from destinations where status='ACTIVE'", Long.class);
        doAnswer(invocation -> {
            invocation.callRealMethod();
            db.update("update destinations set version=version+1 where id=?", id);
            return null;
        }).when(planner).plan(any(), anyList(), anyList(), anyList(), anySet(), anyList());
        try {
            var request = new HashMap<>(input(key)); request.put("requiredDestinationIds", List.of(id));
            var response = call(token, HttpMethod.POST, "/itineraries/generate", request);
            assertEquals(409, response.getStatusCode().value(), response::getBody);
            assertEquals(0, db.queryForObject("select count(*) from itineraries where generation_key=?", Integer.class, key));
        } finally { reset(planner); }
    }

    @Test void categoryReassignmentWhileGenerationCommitsDoesNotDeadlock() throws Exception {
        String email = "admin-lock-" + UUID.randomUUID() + "@example.test";
        var credentials = Map.of("email", email, "password", "StrongPass123!", "fullName", "Lock admin");
        assertTrue(http.postForEntity("/api/v1/auth/register", credentials, String.class).getStatusCode().is2xxSuccessful());
        db.update("update users set role='ROLE_ADMIN' where email=?", email);
        String admin = json.readTree(http.postForEntity("/api/v1/auth/login", credentials, String.class).getBody())
                .path("data").path("token").asText();
        var creation = call(admin, HttpMethod.POST, "/destinations", Map.of(
                "name", "Lock order point", "category", "BEACH", "latitude", 16.05, "longitude", 108.2,
                "priceMinVnd", 0, "priceMaxVnd", 0));
        assertEquals(201, creation.getStatusCode().value(), creation::getBody);
        JsonNode point = json.readTree(creation.getBody()).path("data");
        long id = point.path("id").asLong();
        long food = db.queryForObject("select min(d.id) from destinations d join categories c on c.id=d.category_id where c.code='FOOD' and d.status='ACTIVE'", Long.class);
        String traveler = login(), key = UUID.randomUUID().toString();
        var planned = new CountDownLatch(1); var adminLocked = new CountDownLatch(1);
        var generationNeedsDestination = new CountDownLatch(1);
        var repositoryAnswer = mockingDetails(destinations).getMockCreationSettings().getDefaultAnswer();
        doAnswer(invocation -> {
            invocation.callRealMethod(); planned.countDown();
            assertTrue(adminLocked.await(10, TimeUnit.SECONDS));
            return null;
        }).when(planner).plan(any(), anyList(), anyList(), anyList(), anySet(), anyList());
        doAnswer(invocation -> {
            var result = repositoryAnswer.answer(invocation);
            adminLocked.countDown();
            assertTrue(generationNeedsDestination.await(10, TimeUnit.SECONDS));
            return result;
        }).when(destinations).lockForUpdate(id);
        doAnswer(invocation -> {
            generationNeedsDestination.countDown();
            return repositoryAnswer.answer(invocation);
        }).when(destinations).lockForPlanningValidation(id);
        doAnswer(invocation -> {
            if (planned.getCount() == 0) generationNeedsDestination.countDown();
            return repositoryAnswer.answer(invocation);
        }).when(destinations).lockForPublicSelection(id);
        var executor = Executors.newFixedThreadPool(2);
        try {
            var request = new HashMap<>(input(key)); request.put("requiredDestinationIds", List.of(id, food));
            var generation = executor.submit(() -> call(traveler, HttpMethod.POST, "/itineraries/generate", request));
            assertTrue(planned.await(10, TimeUnit.SECONDS),
                    () -> generation.isDone() ? generation.resultNow().getBody() : "Planner has not started");
            var edit = executor.submit(() -> call(admin, HttpMethod.PUT, "/destinations/" + id, Map.of(
                    "version", point.path("version").asLong(), "name", "Changed category", "category", "FOOD",
                    "latitude", 16.05, "longitude", 108.2)));
            var edited = edit.get(15, TimeUnit.SECONDS);
            var generated = generation.get(15, TimeUnit.SECONDS);
            assertEquals(200, edited.getStatusCode().value(), edited::getBody);
            assertEquals(409, generated.getStatusCode().value(), generated::getBody);
            assertEquals(0, db.queryForObject("select count(*) from itineraries where generation_key=?", Integer.class, key));
        } finally {
            adminLocked.countDown(); generationNeedsDestination.countDown();
            executor.shutdownNow(); reset(planner, destinations);
        }
    }
}
