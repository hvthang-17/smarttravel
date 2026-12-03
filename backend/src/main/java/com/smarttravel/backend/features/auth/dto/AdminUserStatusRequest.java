package com.smarttravel.backend.features.auth.dto;

import jakarta.validation.constraints.NotBlank;

public record AdminUserStatusRequest(@NotBlank(message = "Thiếu trường status") String status) {}
