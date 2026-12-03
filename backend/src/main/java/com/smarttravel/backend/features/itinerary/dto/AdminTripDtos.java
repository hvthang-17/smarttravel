package com.smarttravel.backend.features.itinerary.dto;

import java.time.LocalDate;
import java.util.List;

public final class AdminTripDtos {
    private AdminTripDtos() {}

    public record Trip(long id, String title, String owner, String status, LocalDate startDate, LocalDate endDate) {}
    public record Page(List<Trip> items, boolean hasNext) {}

}
