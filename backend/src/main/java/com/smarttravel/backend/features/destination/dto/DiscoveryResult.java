package com.smarttravel.backend.features.destination.dto;

import java.util.List;

public record DiscoveryResult(List<DestinationDto> items, int page, boolean hasNext) {}
