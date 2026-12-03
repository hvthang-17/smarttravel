package com.smarttravel.backend.features.auth.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Optional;

@Component
public class JwtTokenProvider {

    record Identity(String email, long userId, long authVersion) {}

    private final SecretKey signingKey;
    private final JwtParser parser;
    private final long jwtExpirationMs;

    public JwtTokenProvider(@Value("${app.jwt.secret:}") String jwtSecret,
                            @Value("${app.jwt.expiration-ms:86400000}") long jwtExpirationMs) {
        signingKey = jwtSecret.isBlank() ? Jwts.SIG.HS256.key().build()
                : Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
        parser = Jwts.parser().verifyWith(signingKey).build();
        this.jwtExpirationMs = jwtExpirationMs;
    }

    private SecretKey getSigningKey() {
        return signingKey;
    }

    public String generateToken(String email, String role, long authVersion, long userId) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + jwtExpirationMs);

        return Jwts.builder()
                .subject(email)
                .claim("role", role)
                .claim("userId", userId)
                .id(java.util.UUID.randomUUID().toString())
                .claim("authVersion", authVersion)
                .issuedAt(now)
                .expiration(expiryDate)
                .signWith(getSigningKey(), Jwts.SIG.HS256)
                .compact();
    }

    Optional<Identity> readIdentity(String token) {
        try {
            var claims = parser.parseSignedClaims(token).getPayload();
            var email = claims.getSubject();
            var id = claims.get("userId", Long.class);
            var version = claims.get("authVersion", Long.class);
            if (email == null || email.isBlank() || id == null || id <= 0 || version == null || version < 0) {
                return Optional.empty();
            }
            return Optional.of(new Identity(email, id, version));
        } catch (JwtException | IllegalArgumentException ex) {
            return Optional.empty();
        }
    }
}
