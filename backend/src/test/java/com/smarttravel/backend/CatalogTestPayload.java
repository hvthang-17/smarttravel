package com.smarttravel.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import java.util.LinkedHashMap;
import java.util.Map;

final class CatalogTestPayload {
    private CatalogTestPayload() {}

    // Existing lifecycle tests edit current catalog data; stale/missing versions are tested separately.
    static Object current(TestRestTemplate http, ObjectMapper json, HttpMethod method, String path,
                          Object body, HttpHeaders headers) throws Exception {
        if (!HttpMethod.PUT.equals(method) || !path.matches("/(destinations|categories)/[0-9]+")
                || !(body instanceof Map<?, ?> source) || source.containsKey("version")) return body;
        var response = http.exchange("/api/v1" + path, HttpMethod.GET, new HttpEntity<>(headers), String.class);
        if (!response.getStatusCode().is2xxSuccessful()) return body;
        var payload = new LinkedHashMap<String, Object>();
        source.forEach((key, value) -> payload.put(key.toString(), value));
        payload.put("version", json.readTree(response.getBody()).path("data").path("version").asLong());
        return payload;
    }
}
