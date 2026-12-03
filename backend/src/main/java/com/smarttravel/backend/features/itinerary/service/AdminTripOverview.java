package com.smarttravel.backend.features.itinerary.service;

import com.smarttravel.backend.features.itinerary.dto.AdminTripDtos.*;
import com.smarttravel.backend.features.itinerary.repository.AdminTripReadRepository;
import org.springframework.stereotype.Service;

@Service
public class AdminTripOverview {
    private final AdminTripReadRepository trips;

    public AdminTripOverview(AdminTripReadRepository trips) {
        this.trips = trips;
    }

    public Page page(String search, String status, int page, int size) {
        if (search.length() > 255 || !java.util.Set.of("ALL", "SAVED", "ARCHIVED").contains(status)
                || page < 0 || page > 100_000 || size < 1 || size > 100) {
            throw new IllegalArgumentException("Bộ lọc lịch trình không hợp lệ");
        }
        var query = search.strip().toLowerCase(java.util.Locale.ROOT);
        var results = trips.find(query, status, size + 1, page * size);
        return new Page(results.subList(0, Math.min(size, results.size())), results.size() > size);
    }
}
