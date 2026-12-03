package com.smarttravel.backend.features.admin.repository;

import com.smarttravel.backend.features.admin.dto.DashboardMetrics;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import java.sql.Timestamp;
import java.time.LocalDate;

@Repository
public class DashboardReadRepository {
    private final JdbcTemplate db;

    public DashboardReadRepository(JdbcTemplate db) { this.db = db; }

    public DashboardMetrics read(LocalDate start, LocalDate today, Timestamp from, Timestamp to) {
        return db.queryForObject("""
                select
                  (select count(*) from destinations d join categories c on c.id=d.category_id
                   where d.status='ACTIVE' and c.status='ACTIVE' and c.code in ('BEACH','FOOD','CULTURE','CHECKIN','CAFE','NIGHTLIFE')),
                  (select count(*) from users),
                  (select count(*) from users where status='ACTIVE'),
                  (select count(*) from users where status='LOCKED'),
                  (select count(*) from users where role='ROLE_ADMIN'),
                  (select count(*) from users where created_at>=? and created_at<?),
                  (select count(*) from itineraries where status='SAVED' and created_at>=? and created_at<?),
                  (select count(*) from destination_reviews where status='PUBLISHED' and created_at>=? and created_at<?),
                  (select count(distinct a.entity_id) from audit_logs a join destination_reviews r on r.id=a.entity_id
                   where a.entity_type='REVIEW' and a.action='REPORT' and a.created_at>=? and a.created_at<?)
                """, (rs, row) -> new DashboardMetrics(start, today, rs.getLong(1), rs.getLong(2), rs.getLong(3),
                rs.getLong(4), rs.getLong(5), rs.getLong(6), rs.getLong(7), rs.getLong(8), rs.getLong(9)),
                from, to, from, to, from, to, from, to);
    }
}
