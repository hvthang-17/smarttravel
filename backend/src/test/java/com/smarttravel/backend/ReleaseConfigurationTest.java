package com.smarttravel.backend;

import com.smarttravel.backend.common.ReleaseConfigurationGuard;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

import static org.assertj.core.api.Assertions.assertThat;

class ReleaseConfigurationTest {
    private final ApplicationContextRunner release = new ApplicationContextRunner()
            .withInitializer(context -> context.getEnvironment().setActiveProfiles("release"))
            .withUserConfiguration(ReleaseConfigurationGuard.class)
            .withPropertyValues("spring.datasource.url=jdbc:mysql://localhost/smarttravel_test",
                    "spring.datasource.username=fixture", "spring.datasource.password=fixture",
                    "app.jwt.secret=" + "a".repeat(32));

    @Test void releaseRejectsMissingDatabaseSettingsAndShortSecret() {
        release.withPropertyValues("app.jwt.secret=too-short").run(context ->
                assertThat(context.getStartupFailure()).hasMessageContaining("JWT_SECRET"));
        release.withPropertyValues("spring.datasource.url=").run(context ->
                assertThat(context.getStartupFailure()).hasMessageContaining("SPRING_DATASOURCE_URL"));
        release.withPropertyValues("spring.datasource.username=").run(context ->
                assertThat(context.getStartupFailure()).hasMessageContaining("SPRING_DATASOURCE_USERNAME"));
        release.withPropertyValues("spring.datasource.password=").run(context ->
                assertThat(context.getStartupFailure()).hasMessageContaining("SPRING_DATASOURCE_PASSWORD"));
        release.run(context -> assertThat(context).hasNotFailed());
    }
}
