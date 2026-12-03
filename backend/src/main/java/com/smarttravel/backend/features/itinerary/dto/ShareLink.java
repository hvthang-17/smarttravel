package com.smarttravel.backend.features.itinerary.dto;

import java.time.Instant;

public record ShareLink(String state, String shareToken, String shareUrl, Instant expiresAt) {}
