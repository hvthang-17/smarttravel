package com.smarttravel.backend.features.itinerary.repository;

import com.smarttravel.backend.features.itinerary.dto.AdminTripDtos.Trip;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;

@Repository
public class AdminTripReadRepository {
    private final JdbcTemplate db;

    public AdminTripReadRepository(JdbcTemplate db) { this.db = db; }

    public List<Trip> find(String query, String status, int limit, int offset) {
        return db.query("""
                select i.id,i.title,u.full_name,i.status,i.start_date,i.end_date from itineraries i
                join users u on u.id=i.user_id where i.status<>'DRAFT' and (?='ALL' or i.status=?)
                and (?='' or locate(?, lower(i.title))>0 or locate(?, lower(u.full_name))>0)
                order by i.updated_at desc,i.id desc limit ? offset ?
                """, (rs, row) -> new Trip(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4),
                rs.getObject(5, LocalDate.class), rs.getObject(6, LocalDate.class)),
                status, status, query, query, query, limit, offset);
    }
}
