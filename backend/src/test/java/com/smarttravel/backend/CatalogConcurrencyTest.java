package com.smarttravel.backend;

import com.fasterxml.jackson.databind.*;
import com.smarttravel.backend.features.auth.domain.User;
import com.smarttravel.backend.features.auth.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.*;
import java.util.*;
import java.util.concurrent.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@ContextConfiguration(initializers = TestDatabaseGuard.class)
class CatalogConcurrencyTest {
    @Autowired TestRestTemplate http;
    @Autowired ObjectMapper json;
    @Autowired UserRepository users;
    @Autowired PasswordEncoder encoder;

    private String admin() throws Exception {
        var email = "catalog-version-" + UUID.randomUUID() + "@example.test";
        users.saveAndFlush(new User(email, encoder.encode("catalog-test-password"), "Catalog admin", "ROLE_ADMIN"));
        return call(HttpMethod.POST, "/auth/login", Map.of("email", email, "password", "catalog-test-password"), null, 200).path("token").asText();
    }
    private ResponseEntity<String> send(HttpMethod method, String path, Object body, String token) {
        var headers = new HttpHeaders(); headers.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) headers.setBearerAuth(token);
        return http.exchange("/api/v1" + path, method, new HttpEntity<>(body, headers), String.class);
    }
    private JsonNode call(HttpMethod method, String path, Object body, String token, int status) throws Exception {
        var result = send(method, path, body, token);
        assertEquals(status, result.getStatusCode().value(), result.getBody());
        return json.readTree(result.getBody()).path("data");
    }
    private JsonNode create(String token) throws Exception {
        return call(HttpMethod.POST, "/destinations", Map.of("name", "Version test", "category", "FOOD",
                "latitude", 16.05, "longitude", 108.2, "featuredReason", "Biên tập ban đầu"), token, 201);
    }
    private Map<String, Object> edit(long version, String name) {
        return new HashMap<>(Map.of("version", version, "name", name, "latitude", 16.06, "longitude", 108.21));
    }

    @org.springframework.beans.factory.annotation.Autowired jakarta.persistence.EntityManagerFactory emf;
    @org.springframework.beans.factory.annotation.Autowired org.springframework.jdbc.core.JdbcTemplate db;

    @Test void categoryListCountsInOneQueryAndCatalogPagesPreserveVisibility() throws Exception {
        var stats = emf.unwrap(org.hibernate.SessionFactory.class).getStatistics();
        stats.setStatisticsEnabled(true);
        try {
            stats.clear();
            var categories = call(HttpMethod.GET, "/categories", null, null, 200);
            assertTrue(categories.size() > 1);
            assertEquals(2, stats.getPrepareStatementCount());
        } finally {
            stats.setStatisticsEnabled(false);
        }

        var token = admin();
        var marker = "Paged-" + UUID.randomUUID();
        for (int i = 0; i < 3; i++) {
            call(HttpMethod.POST, "/destinations", Map.of("name", marker + "-" + i, "category", "FOOD",
                    "latitude", 16.05, "longitude", 108.2, "priceMinVnd", 30000 - i * 10000,
                    "status", i == 2 ? "INACTIVE" : "ACTIVE"), token, 201);
        }
        var path = "/destinations/page?search=" + marker + "&size=1&sort=PRICE_ASC";
        var firstPage = call(HttpMethod.GET, path, null, null, 200);
        assertEquals(2, firstPage.path("total").asInt());
        assertTrue(firstPage.path("hasNext").asBoolean());
        assertEquals(marker + "-1", firstPage.path("items").get(0).path("name").asText());
        var secondPage = call(HttpMethod.GET, path + "&page=1", null, null, 200);
        assertEquals(marker + "-0", secondPage.path("items").get(0).path("name").asText());
        var adminPage = call(HttpMethod.GET, path + "&status=ALL", null, token, 200);
        assertEquals(3, adminPage.path("total").asInt());
        assertEquals(marker + "-2", adminPage.path("items").get(0).path("name").asText());
        call(HttpMethod.GET, path + "&status=ALL", null, null, 403);
        call(HttpMethod.GET, "/destinations/stats", null, null, 403);
        assertTrue(call(HttpMethod.GET, "/destinations/stats", null, token, 200).path("total").asInt() >= 3);
    }

    @Test void databaseRejectsCorruptGalleryAndPreservesEmptyGallery() throws Exception {
        var token = admin();
        var point = create(token);
        var id = point.path("id").asLong();
        var path = "/destinations/" + id;
        assertTrue(call(HttpMethod.GET, path, null, null, 200).path("subImages").isArray());
        var error = assertThrows(org.springframework.dao.DataAccessException.class,
                () -> db.update("update destinations set sub_images=? where id=?", "[123]", id));
        assertEquals(3819, assertInstanceOf(java.sql.SQLException.class, error.getMostSpecificCause()).getErrorCode());
        assertTrue(call(HttpMethod.GET, path, null, null, 200).path("subImages").isArray());
        db.update("update destinations set sub_images=null where id=?", id);
    }

    @Test void statusPreservesContentAndInvalidatesOldForms() throws Exception {
        var token = admin(); var original = create(token); var path = "/destinations/" + original.path("id").asLong();
        var changed = call(HttpMethod.PUT, path, edit(original.path("version").asLong(), "Tên mới"), token, 200);
        var hidden = call(HttpMethod.PATCH, path + "/status", Map.of("status", "INACTIVE"), token, 200);
        assertEquals(changed.path("name"), hidden.path("name"));
        assertEquals(changed.path("latitude"), hidden.path("latitude"));
        assertTrue(hidden.path("version").asLong() > changed.path("version").asLong());
        call(HttpMethod.PUT, path, edit(changed.path("version").asLong(), "Form cũ"), token, 409);
        call(HttpMethod.PATCH, path + "/status", Map.of("status", "INACTIVE"), token, 200);
        call(HttpMethod.PATCH, path + "/status", Map.of("status", "ACTIVE", "name", "Không được ghi"), token, 400);
        call(HttpMethod.PATCH, path + "/status", Map.of("status", "ACTIVE"), null, 401);
        var current = call(HttpMethod.GET, path, null, token, 200);
        assertEquals("Tên mới", current.path("name").asText());
    }

    @Test void simultaneousEditsOnlyCommitOneVersionAndNullClearsFeaturedReason() throws Exception {
        var token = admin(); var point = create(token); var path = "/destinations/" + point.path("id").asLong();
        var gate = new CountDownLatch(1);
        try (var executor = Executors.newFixedThreadPool(2)) {
            Callable<Integer> first = () -> { gate.await(); return send(HttpMethod.PUT, path, edit(point.path("version").asLong(), "A"), token).getStatusCode().value(); };
            Callable<Integer> second = () -> { gate.await(); return send(HttpMethod.PUT, path, edit(point.path("version").asLong(), "B"), token).getStatusCode().value(); };
            var a = executor.submit(first); var b = executor.submit(second); gate.countDown();
            assertEquals(List.of(200, 409), java.util.stream.Stream.of(a.get(20, TimeUnit.SECONDS), b.get(20, TimeUnit.SECONDS)).sorted().toList());
        }
        var current = call(HttpMethod.GET, path, null, token, 200);
        assertEquals("Biên tập ban đầu", current.path("featuredReason").asText());
        var body = edit(current.path("version").asLong(), "Xóa nhãn"); body.put("featuredReason", null);
        assertTrue(call(HttpMethod.PUT, path, body, token, 200).path("featuredReason").isNull());
        body.remove("version"); call(HttpMethod.PUT, path, body, token, 400);
    }

    @Test void categoryVersionAndExplicitStatusProtectStaleForms() throws Exception {
        var token = admin(); var categories = call(HttpMethod.GET, "/categories", null, token, 200);
        var original = categories.get(0); var path = "/categories/" + original.path("id").asLong();
        try {
            var updated = call(HttpMethod.PUT, path, Map.of("version", original.path("version").asLong(), "name", original.path("name").asText()), token, 200);
            call(HttpMethod.PATCH, path + "/status", Map.of("status", "INACTIVE"), token, 200);
            call(HttpMethod.PUT, path, Map.of("version", updated.path("version").asLong(), "name", "Stale"), token, 409);
            call(HttpMethod.PUT, path, Map.of("name", "Missing version"), token, 400);
        } finally {
            call(HttpMethod.PATCH, path + "/status", Map.of("status", original.path("status").asText()), token, 200);
        }
    }

    @Test void curatedSeedProducesFeasibleFeaturedStopWithoutRequiredInput() throws Exception {
        var token = admin();
        var date = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh")).plusDays(7).toString();
        var trip = call(HttpMethod.POST, "/itineraries/generate", Map.of(
                "title", "Curated one-day trip", "startDate", date, "endDate", date,
                "travelersCount", 2, "maxBudgetVnd", 1_000_000, "pace", "balanced",
                "preferredCategories", List.of("CHECKIN"), "generationKey", UUID.randomUUID().toString()), token, 200);
        var featured = trip.path("days").get(0).path("items").valueStream()
                .filter(item -> item.path("featuredRecommendation").asBoolean()).findFirst().orElseThrow();
        assertEquals("Cầu Rồng", featured.path("destination").path("name").asText());
        assertFalse(featured.path("recommendationReason").asText().isBlank());
        assertTrue(trip.path("totalEstimatedCost").asLong() <= 1_000_000);
    }
}
