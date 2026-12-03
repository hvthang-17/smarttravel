package com.smarttravel.backend.common;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record CatalogStatusRequest(
        @NotNull @Pattern(regexp = "ACTIVE|INACTIVE") String status) {
    @JsonAnySetter
    public void rejectOtherFields(String name, Object value) {
        throw new IllegalArgumentException("Thao tác trạng thái chỉ nhận trường status");
    }
}
