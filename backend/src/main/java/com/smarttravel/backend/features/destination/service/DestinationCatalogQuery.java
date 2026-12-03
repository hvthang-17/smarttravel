package com.smarttravel.backend.features.destination.service;

import com.smarttravel.backend.common.CurrentUser;
import com.smarttravel.backend.features.category.service.CatalogPolicy;
import com.smarttravel.backend.features.destination.dto.CatalogDestinationPage;
import com.smarttravel.backend.features.destination.mapper.DestinationMapper;
import com.smarttravel.backend.features.destination.repository.DestinationRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Set;

@Service
@Transactional(readOnly = true)
public class DestinationCatalogQuery {
    private final DestinationRepository destinations;
    private final DestinationMapper mapper;
    private final DestinationRatings ratings;
    private final com.smarttravel.backend.features.destination.repository.DestinationCatalogRead catalogRead;

    public DestinationCatalogQuery(DestinationRepository destinations, DestinationMapper mapper, DestinationRatings ratings,
                                   com.smarttravel.backend.features.destination.repository.DestinationCatalogRead catalogRead) {
        this.destinations = destinations;
        this.mapper = mapper;
        this.ratings = ratings;
        this.catalogRead = catalogRead;
    }

    public CatalogDestinationPage page(String category, Long categoryId, String status, String search,
                                       String sort, int page, int size) {
        if (page < 0 || page > 100_000 || size < 1 || size > 100
                || !Set.of("DEFAULT", "RATING_DESC", "REVIEWS_DESC", "NAME_ASC", "PRICE_ASC").contains(sort)) {
            throw new IllegalArgumentException("Trang, kích thước hoặc thứ tự không hợp lệ");
        }
        if (categoryId != null && categoryId <= 0) throw new IllegalArgumentException("categoryId phải dương");
        if (category != null && !category.isBlank() && !Set.of("ALL", "Tất cả").contains(category)) {
            CatalogPolicy.requireCode(category);
        }
        boolean admin = CurrentUser.isAdmin();
        String selectedStatus = status == null || status.isBlank() ? "ACTIVE" : status.strip().toUpperCase(Locale.ROOT);
        if (!admin && !"ACTIVE".equals(selectedStatus)) {
            throw new AccessDeniedException("Chỉ quản trị viên được xem địa điểm ẩn");
        }
        if (!Set.of("ACTIVE", "INACTIVE", "ALL").contains(selectedStatus)) {
            throw new IllegalArgumentException("Trạng thái địa điểm không hợp lệ");
        }
        String code = categoryId != null || category == null || category.isBlank()
                || Set.of("ALL", "Tất cả").contains(category) ? null : category.strip().toLowerCase(Locale.ROOT);
        String term = search == null ? "" : search.strip().toLowerCase(Locale.ROOT);
        if (term.length() > 180) throw new IllegalArgumentException("Từ khóa không được quá 180 ký tự");
        var result = catalogRead.page(categoryId, code, "ALL".equals(selectedStatus) ? null : selectedStatus,
                admin, CatalogPolicy.CODES, term, sort, PageRequest.of(page, size));
        return new CatalogDestinationPage(ratings.enrich(result.stream().map(mapper::toDto).toList()),
                result.getTotalElements(), result.hasNext());
    }

    public CatalogDestinationPage.Stats stats() {
        if (!CurrentUser.isAdmin()) throw new AccessDeniedException("Admin required");
        var stats = destinations.catalogStats();
        return new CatalogDestinationPage.Stats(stats.getTotal(), stats.getActive(), stats.getInactive(),
                stats.getAverageRating());
    }
}
