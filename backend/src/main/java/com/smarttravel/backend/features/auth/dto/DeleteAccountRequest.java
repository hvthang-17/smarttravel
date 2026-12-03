package com.smarttravel.backend.features.auth.dto;

import jakarta.validation.constraints.*;

public record DeleteAccountRequest(@NotBlank @Size(max = 72) String password, @NotNull @AssertTrue Boolean confirmed) {}
