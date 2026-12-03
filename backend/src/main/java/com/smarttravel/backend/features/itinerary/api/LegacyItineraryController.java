package com.smarttravel.backend.features.itinerary.api;

import com.smarttravel.backend.common.ApiResponse;
import com.smarttravel.backend.features.itinerary.dto.ItineraryRequestDto;
import com.smarttravel.backend.features.itinerary.dto.ItineraryResponseDto;
import com.smarttravel.backend.features.itinerary.service.LegacyItineraryCreation;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/itineraries")
public class LegacyItineraryController {

    private final LegacyItineraryCreation creation;

    public LegacyItineraryController(LegacyItineraryCreation creation) {
        this.creation = creation;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ItineraryResponseDto>> createItinerary(
            Authentication authentication,
            @Valid @RequestBody ItineraryRequestDto request) {
        String email = authentication.getName();
        ItineraryResponseDto dto = creation.create(email, request);
        return ResponseEntity.ok(ApiResponse.success(dto, "Tạo lịch trình thành công"));
    }
}
