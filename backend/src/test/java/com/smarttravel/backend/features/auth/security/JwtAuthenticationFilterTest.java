package com.smarttravel.backend.features.auth.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttravel.backend.features.auth.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class JwtAuthenticationFilterTest {
    private final UserRepository users = mock(UserRepository.class);
    private final ObjectMapper json = new ObjectMapper();
    private final String key = "a".repeat(32);
    private final JwtTokenProvider signer = new JwtTokenProvider(key, 60_000);
    private final JwtAuthenticationFilter filter = new JwtAuthenticationFilter(new JwtTokenProvider(key, 60_000), users, json);

    @Test void invalidTokenContinuesAsAnonymousWithoutDatabaseLookup() throws Exception {
        var request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer malformed");
        var response = new MockHttpServletResponse();
        var chain = mock(jakarta.servlet.FilterChain.class);
        filter.doFilter(request, response, chain);
        verify(chain).doFilter(request, response);
        verifyNoInteractions(users);
    }

    @Test void stableKeyVerifiesAcrossInstancesAndDatabaseFailureReturns503WithoutSecrets() throws Exception {
        var email = "fixture@example.test";
        var request = new MockHttpServletRequest();
        var token = signer.generateToken(email, "ROLE_USER", 0, 1);
        request.addHeader("Authorization", "Bearer " + token);
        when(users.findByEmail(email)).thenThrow(new DataAccessResourceFailureException("private-db-detail"));
        var response = new MockHttpServletResponse();
        var chain = mock(jakarta.servlet.FilterChain.class);

        filter.doFilter(request, response, chain);

        assertEquals(503, response.getStatus());
        assertFalse(json.readTree(response.getContentAsString()).path("success").asBoolean(true));
        assertFalse(response.getContentAsString().contains("private-db-detail"));
        assertFalse(response.getContentAsString().contains(token));
        verifyNoInteractions(chain);
    }
}
