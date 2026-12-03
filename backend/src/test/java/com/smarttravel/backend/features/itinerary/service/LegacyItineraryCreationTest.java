package com.smarttravel.backend.features.itinerary.service;

import com.smarttravel.backend.features.itinerary.dto.GenerateItineraryRequest;
import com.smarttravel.backend.features.itinerary.dto.ItineraryRequestDto;
import com.smarttravel.backend.features.itinerary.dto.ItineraryResponseDto;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class LegacyItineraryCreationTest {
    private final ItineraryService itineraries = mock(ItineraryService.class);
    private final LegacyItineraryCreation creation = new LegacyItineraryCreation(itineraries,
            jakarta.validation.Validation.buildDefaultValidatorFactory().getValidator());

    @Test
    void missingLegacyFieldsKeepExistingDefaults() {
        var before = LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh"));
        creation.create("owner@example.test", new ItineraryRequestDto());
        var after = LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh"));
        var input = ArgumentCaptor.forClass(GenerateItineraryRequest.class);
        verify(itineraries).generateItineraryDto(eq("owner@example.test"), input.capture());
        var request = input.getValue();
        assertEquals("Chuyến đi Đà Nẵng", request.getTitle());
        assertFalse(request.getStartDate().isBefore(before));
        assertFalse(request.getStartDate().isAfter(after));
        assertFalse(request.getEndDate().isBefore(before.plusDays(2)));
        assertFalse(request.getEndDate().isAfter(after.plusDays(2)));
        assertEquals(2, request.getTravelersCount());
        assertEquals(5_000_000L, request.getMaxBudgetVnd());
        assertEquals("balanced", request.getPace());
        assertNull(request.getPreferredCategories());
    }

    @Test
    void explicitLegacyInputReachesGenerationWithoutReplacement() {
        var input = new ItineraryRequestDto();
        input.setTitle("Một ngày ở Đà Nẵng");
        input.setStartDate(LocalDate.of(2026, 12, 10));
        input.setEndDate(input.getStartDate());
        input.setTravelersCount(3);
        input.setMaxBudgetVnd(600_000L);
        input.setPace("relaxed");
        input.setPreferredCategories(List.of("CULTURE", "CAFE"));
        var expected = new ItineraryResponseDto();
        when(itineraries.generateItineraryDto(anyString(), any())).thenReturn(expected);

        assertSame(expected, creation.create("owner@example.test", input));
        verify(itineraries).generateItineraryDto(eq("owner@example.test"), argThat(request ->
                input.getTitle().equals(request.getTitle())
                        && input.getStartDate().equals(request.getStartDate())
                        && input.getEndDate().equals(request.getEndDate())
                        && input.getTravelersCount().equals(request.getTravelersCount())
                        && input.getMaxBudgetVnd().equals(request.getMaxBudgetVnd())
                        && input.getPace().equals(request.getPace())
                        && input.getPreferredCategories().equals(request.getPreferredCategories())));
    }
}
