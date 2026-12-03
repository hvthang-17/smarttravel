package com.smarttravel.backend.features.destination.repository;

import com.smarttravel.backend.features.destination.domain.Destination;
import jakarta.persistence.EntityManager;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
public class DestinationCatalogRead {
    private final EntityManager entityManager;
    private final CatalogSubstringCandidates substringCandidates;

    public DestinationCatalogRead(EntityManager entityManager, CatalogSubstringCandidates substringCandidates) {
        this.entityManager = entityManager;
        this.substringCandidates = substringCandidates;
    }

    public Page<Destination> page(Long categoryId, String category, String status, boolean admin,
                                  Set<String> codes, String search, String sort, Pageable pageable) {
        var filters = new ArrayList<String>();
        var params = new HashMap<String, Object>();
        if (status != null) {
            filters.add("d.status = :status"); params.put("status", status);
        }
        if (!admin) {
            filters.add("d.status = 'ACTIVE' and c.status = 'ACTIVE' and c.code in :codes");
            params.put("codes", codes);
        }
        if (categoryId != null) {
            filters.add("c.id = :categoryId"); params.put("categoryId", categoryId);
        } else if (category != null) {
            filters.add("c.code = :category"); params.put("category", category.toUpperCase(Locale.ROOT));
        }
        if (!search.isEmpty()) {
            var candidates = substringCandidates.find(search);
            if (candidates.isPresent()) {
                if (candidates.get().isEmpty()) return new PageImpl<>(List.of(), pageable, 0);
                filters.add("d.id in :matchingIds"); params.put("matchingIds", candidates.get());
            }
            filters.add("(locate(:search, lower(d.name)) > 0 or locate(:search, lower(d.address)) > 0 or locate(:search, lower(d.description)) > 0)");
            params.put("search", search);
        }
        String order = switch (sort) {
            case "DEFAULT" -> "d.id asc";
            case "RATING_DESC" -> "coalesce(d.rating, -1) desc, d.id asc";
            case "REVIEWS_DESC" -> "coalesce(d.reviewCount, -1) desc, d.id asc";
            case "NAME_ASC" -> "d.name asc, d.id asc";
            case "PRICE_ASC" -> "case when d.priceMinVnd is null and d.priceMaxVnd is null then 1 else 0 end, coalesce(d.priceMinVnd, d.priceMaxVnd), d.id asc";
            default -> throw new IllegalArgumentException("Thứ tự không hợp lệ");
        };
        String where = filters.isEmpty() ? "" : " where " + String.join(" and ", filters);
        var query = entityManager.createQuery("select d from Destination d join fetch d.category c" + where + " order by " + order, Destination.class);
        var count = entityManager.createQuery("select count(d) from Destination d join d.category c" + where, Long.class);
        params.forEach((key, value) -> { query.setParameter(key, value); count.setParameter(key, value); });
        var items = query.setFirstResult(Math.toIntExact(pageable.getOffset())).setMaxResults(pageable.getPageSize()).getResultList();
        return org.springframework.data.support.PageableExecutionUtils.getPage(items, pageable, count::getSingleResult);
    }
}
