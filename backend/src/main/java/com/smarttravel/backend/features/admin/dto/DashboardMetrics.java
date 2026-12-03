package com.smarttravel.backend.features.admin.dto;

import java.time.LocalDate;

public record DashboardMetrics(LocalDate from, LocalDate to, long activeDestinations, long totalUsers, long activeUsers,
                          long lockedUsers, long administrators, long newUsers, long createdSavedTrips,
                          long publishedReviews, long reportedReviews) {}
