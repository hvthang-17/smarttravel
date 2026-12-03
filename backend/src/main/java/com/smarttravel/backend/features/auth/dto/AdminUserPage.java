package com.smarttravel.backend.features.auth.dto;

import java.util.List;

public record AdminUserPage(List<AdminUserResponseDto> items, boolean hasNext) {}
