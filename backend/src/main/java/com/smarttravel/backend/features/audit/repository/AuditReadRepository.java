package com.smarttravel.backend.features.audit.repository;

import com.smarttravel.backend.features.audit.dto.AuditDtos.Filter;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;

@Repository
public class AuditReadRepository {
    public record Entry(long id, Long actorId, String actorName, String action, String entity, Long entityId,
                        Instant createdAt, String details) {}
    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private final NamedParameterJdbcTemplate db;

    public AuditReadRepository(NamedParameterJdbcTemplate db) { this.db = db; }

    public List<Entry> find(Filter filter, int offset, int limit) {
        var actor = text(filter.actor());
        var params = new MapSqlParameterSource().addValue("offset", offset).addValue("limit", limit);
        var sql = new StringBuilder("""
                select id,user_id,actor_name,action,entity_type,entity_id,created_at,details from audit_logs where 1=1
                """);
        if (!actor.isEmpty()) {
            sql.append(" and locate(:actor, lower(actor_name)) > 0");
            params.addValue("actor", actor.toLowerCase(Locale.ROOT));
        }
        if (filter.actorId() != null) {
            sql.append(" and user_id = :actorId");
            params.addValue("actorId", filter.actorId());
        }
        equal(sql, params, "action", filter.action());
        equal(sql, params, "entity_type", filter.entity());
        if (filter.from() != null) {
            sql.append(" and created_at >= :lower");
            params.addValue("lower", boundary(filter.from()));
        }
        if (filter.to() != null) {
            sql.append(" and created_at < :upper");
            params.addValue("upper", boundary(filter.to().plusDays(1)));
        }
        sql.append(" order by created_at desc,id desc limit :limit offset :offset");
        return db.query(sql.toString(), params, (rs, index) -> new Entry(rs.getLong("id"),
                rs.getObject("user_id", Long.class), rs.getString("actor_name"), rs.getString("action"),
                rs.getString("entity_type"), rs.getObject("entity_id", Long.class),
                rs.getTimestamp("created_at").toInstant(),
                rs.getString("details")));
    }

    private static void equal(StringBuilder sql, MapSqlParameterSource params, String column, String value) {
        var normalized = text(value).toUpperCase(Locale.ROOT);
        if (normalized.isEmpty()) return;
        sql.append(" and ").append(column).append(" = :").append(column);
        params.addValue(column, normalized);
    }

    private static Timestamp boundary(LocalDate date) {
        return Timestamp.from(date.atStartOfDay(ZONE).toInstant());
    }

    private static String text(String value) { return value == null ? "" : value.strip(); }

}
