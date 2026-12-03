package com.smarttravel.backend.common;

import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;

import java.nio.charset.StandardCharsets;

@Configuration
@Profile("release")
public class ReleaseConfigurationGuard {
    @Bean
    static BeanFactoryPostProcessor releaseConfigurationSafety(Environment environment) {
        return factory -> {
            if (environment.matchesProfiles("test")) {
                throw new IllegalStateException("Profiles release and test cannot be combined");
            }
            var url = environment.getProperty("spring.datasource.url", "");
            if (!url.startsWith("jdbc:mysql://") || url.length() == "jdbc:mysql://".length()) {
                throw new IllegalStateException("Release requires a MySQL SPRING_DATASOURCE_URL");
            }
            requireNonBlank(environment, "spring.datasource.username", "SPRING_DATASOURCE_USERNAME");
            requireNonBlank(environment, "spring.datasource.password", "SPRING_DATASOURCE_PASSWORD");
            var secret = environment.getProperty("app.jwt.secret", "");
            if (secret.isBlank() || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
                throw new IllegalStateException("Release requires JWT_SECRET with at least 32 UTF-8 bytes");
            }
        };
    }

    private static void requireNonBlank(Environment environment, String property, String name) {
        if (environment.getProperty(property, "").isBlank()) {
            throw new IllegalStateException("Release requires " + name);
        }
    }
}
