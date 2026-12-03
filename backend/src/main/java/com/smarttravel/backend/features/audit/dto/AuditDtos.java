package com.smarttravel.backend.features.audit.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class AuditDtos {
    private AuditDtos() {}

    public record Filter(String actor, Long actorId, String action, String entity,
                         @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate from,
                         @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate to) {}
    public record Row(long id, Long actorId, String actorName, String action, String entity, Long entityId,
                      Instant createdAt, Map<String, Object> details) {}
    public record Page(List<Row> items, boolean hasNext, int page) {}
    public record Export(String filename, String csv) {}
}
