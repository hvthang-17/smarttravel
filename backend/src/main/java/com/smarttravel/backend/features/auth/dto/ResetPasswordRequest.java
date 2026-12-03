package com.smarttravel.backend.features.auth.dto;

import jakarta.validation.constraints.*;

public record ResetPasswordRequest(@NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{43}") String code, @NotBlank @Size(max = 72) String password) {}
