package com.smarttravel.backend.features.itinerary.dto;

import java.util.List;

public record TripPage(List<ItineraryResponseDto> items, int page, boolean hasNext, long total) {}
