package com.smarttravel.backend.features.destination.dto;

import java.util.List;

public record CatalogDestinationPage(List<DestinationDto> items, long total, boolean hasNext) {
    public record Stats(long total, long active, long inactive, Double averageRating) {}
}
