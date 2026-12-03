package com.smarttravel.backend.features.admin.service;

import com.smarttravel.backend.features.admin.dto.DashboardMetrics;
import org.springframework.stereotype.Service;
import com.smarttravel.backend.features.admin.repository.DashboardReadRepository;


import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.ZoneId;

@Service
public class AdminDashboardService {
    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private final DashboardReadRepository metrics;

    public AdminDashboardService(DashboardReadRepository metrics) { this.metrics = metrics; }

    public DashboardMetrics summary(int days) {
        if (!java.util.Set.of(7, 30, 90).contains(days)) throw new IllegalArgumentException("Chọn 7, 30 hoặc 90 ngày");
        var today = LocalDate.now(ZONE);
        var start = today.minusDays(days - 1L);
        var from = Timestamp.from(start.atStartOfDay(ZONE).toInstant());
        var to = Timestamp.from(today.plusDays(1).atStartOfDay(ZONE).toInstant());
        return metrics.read(start, today, from, to);
    }
}
