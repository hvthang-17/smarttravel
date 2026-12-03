package com.smarttravel.backend.features.itinerary.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RenameItineraryRequest(@NotBlank @Size(max = 255) String title) {}
