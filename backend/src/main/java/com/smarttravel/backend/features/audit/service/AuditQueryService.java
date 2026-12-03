package com.smarttravel.backend.features.audit.service;

import com.smarttravel.backend.features.audit.dto.AuditDtos.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttravel.backend.features.audit.repository.AuditReadRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

@Service
public class AuditQueryService {
    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final int EXPORT_LIMIT = 5000;
    private final AuditReadRepository events;
    private final ObjectMapper json;

    public AuditQueryService(AuditReadRepository events, ObjectMapper json) {
        this.events = events;
        this.json = json;
    }

    public Page page(Filter filter, int page, int size) {
        if (page < 0 || page > 100_000 || size < 1 || size > 100) {
            throw new IllegalArgumentException("Phân trang audit không hợp lệ");
        }
        var rows = query(filter, page * size, size + 1);
        return new Page(rows.subList(0, Math.min(size, rows.size())), rows.size() > size, page);
    }

    public Export export(Filter filter) {
        var rows = query(filter, 0, EXPORT_LIMIT + 1);
        if (rows.size() > EXPORT_LIMIT) throw new IllegalArgumentException("Hãy thu hẹp bộ lọc để xuất tối đa 5.000 sự kiện");
        var csv = new StringBuilder("id,actorId,actorName,action,entity,entityId,createdAtUtc,details\r\n");
        for (var row : rows) {
            csv.append(String.join(",", cell(row.id()), cell(row.actorId()), cell(row.actorName()),
                    cell(row.action()), cell(row.entity()), cell(row.entityId()), cell(row.createdAt()),
                    cell(serialize(row.details())))).append("\r\n");
        }
        return new Export("audit-" + LocalDate.now(ZONE) + ".csv", csv.toString());
    }

    private List<Row> query(Filter filter, int offset, int limit) {
        var actor = filter.actor() == null ? "" : filter.actor().strip();
        if (actor.length() > 150 || (filter.actorId() != null && filter.actorId() <= 0)
                || (filter.from() != null && filter.to() != null && filter.from().isAfter(filter.to()))) {
            throw new IllegalArgumentException("Bộ lọc audit không hợp lệ");
        }
        for (var code : Arrays.asList(filter.action(), filter.entity())) {
            if (code != null && !code.strip().isEmpty() && !code.strip().toUpperCase(Locale.ROOT).matches("[A-Z_]{1,50}")) {
                throw new IllegalArgumentException("Mã bộ lọc audit không hợp lệ");
            }
        }
        return events.find(filter, offset, limit).stream().map(entry -> new Row(entry.id(), entry.actorId(),
                entry.actorName(), entry.action(), entry.entity(), entry.entityId(), entry.createdAt(),
                details(entry.entity(), entry.action(), entry.details()))).toList();
    }

    private Map<String, Object> details(String type, String action, String value) {
        if (value == null) return Map.of();
        try {
            Map<String, Object> raw = json.readValue(value, new TypeReference<>() {});
            return raw == null ? Map.of() : AuditService.safeDetails(type, action, raw);
        } catch (com.fasterxml.jackson.core.JsonProcessingException ignored) {
            return Map.of();
        }
    }

    private String serialize(Map<String, Object> value) {
        try { return json.writeValueAsString(value); }
        catch (com.fasterxml.jackson.core.JsonProcessingException error) { throw new IllegalStateException(error); }
    }

    private static String cell(Object value) {
        var text = value == null ? "" : String.valueOf(value);
        var stripped = text.stripLeading();
        if (!stripped.isEmpty() && "=+-@".indexOf(stripped.charAt(0)) >= 0) text = "'" + text;
        return "\"" + text.replace("\"", "\"\"") + "\"";
    }
}
