package com.smarttravel.backend;

import com.smarttravel.backend.features.itinerary.domain.GenerationKey;
import com.smarttravel.backend.features.itinerary.dto.GenerateItineraryRequest;
import jakarta.validation.Validation;
import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class GenerationKeyTest {
    @Test void requestAndLookupAcceptTheSameCharactersAndLengthBoundaries() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var request = new GenerateItineraryRequest();
            for (String key : List.of("a", "abc", "0_-", "a".repeat(64))) {
                request.setGenerationKey(key);
                assertTrue(factory.getValidator().validateProperty(request, "generationKey").isEmpty(), key);
                assertDoesNotThrow(() -> GenerationKey.require(key));
            }
            for (String key : List.of("", "a".repeat(65), "ABC", "with space", "abc\n", "đà-nẵng", "key/part")) {
                request.setGenerationKey(key);
                assertFalse(factory.getValidator().validateProperty(request, "generationKey").isEmpty(), key);
                assertThrows(IllegalArgumentException.class, () -> GenerationKey.require(key));
            }
        }
    }

    @Test void creationCanOmitTheKeyButLookupRequiresIt() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            assertTrue(factory.getValidator().validateProperty(new GenerateItineraryRequest(), "generationKey").isEmpty());
        }
        assertThrows(IllegalArgumentException.class, () -> GenerationKey.require(null));
    }
}
