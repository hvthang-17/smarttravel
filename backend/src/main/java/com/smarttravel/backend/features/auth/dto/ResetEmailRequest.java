package com.smarttravel.backend.features.auth.dto;

import jakarta.validation.constraints.*;

public record ResetEmailRequest(@NotBlank @Email @Size(max = 180) String email) {}
