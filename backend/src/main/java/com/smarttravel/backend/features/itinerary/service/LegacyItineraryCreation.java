package com.smarttravel.backend.features.itinerary.service;

import com.smarttravel.backend.features.itinerary.dto.GenerateItineraryRequest;
import com.smarttravel.backend.features.itinerary.dto.ItineraryRequestDto;
import com.smarttravel.backend.features.itinerary.dto.ItineraryResponseDto;
import jakarta.validation.Validator;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.ZoneId;

@Service
public class LegacyItineraryCreation {
    private final ItineraryService itineraries;

    private final Validator validator;

    public LegacyItineraryCreation(ItineraryService itineraries, Validator validator) {
        this.validator = validator;
        this.itineraries = itineraries;
    }

    public ItineraryResponseDto create(String email, ItineraryRequestDto request) {
        var genReq = new GenerateItineraryRequest();
        var today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        genReq.setTitle(request.getTitle() != null ? request.getTitle() : "Chuyến đi Đà Nẵng");
        genReq.setStartDate(request.getStartDate() != null ? request.getStartDate() : today);
        genReq.setEndDate(request.getEndDate() != null ? request.getEndDate() : today.plusDays(2));
        genReq.setTravelersCount(request.getTravelersCount() != null ? request.getTravelersCount() : 2);
        genReq.setMaxBudgetVnd(request.getMaxBudgetVnd() != null ? request.getMaxBudgetVnd() : 5000000L);
        genReq.setPace(request.getPace() != null ? request.getPace() : "balanced");
        genReq.setPreferredCategories(request.getPreferredCategories());

        var errors = validator.validate(genReq);
        if (!errors.isEmpty()) {
            throw new jakarta.validation.ConstraintViolationException(errors);
        }
        return itineraries.generateItineraryDto(email, genReq);
    }
}
