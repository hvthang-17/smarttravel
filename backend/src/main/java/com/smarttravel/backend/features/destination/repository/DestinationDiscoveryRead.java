package com.smarttravel.backend.features.destination.repository;

import com.smarttravel.backend.features.destination.domain.Destination;
import jakarta.persistence.EntityManager;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
public class DestinationDiscoveryRead {
    private final EntityManager entityManager;
    private final DiscoverySubstringCandidates candidates;

    public DestinationDiscoveryRead(EntityManager entityManager, DiscoverySubstringCandidates candidates) {
        this.entityManager = entityManager;
        this.candidates = candidates;
    }

    public Slice<Destination> find(String search, Set<String> codes, Long min, Long max, Pageable page) {
        var filters = new ArrayList<String>();
        var params = new HashMap<String, Object>();
        filters.add("d.status = 'ACTIVE' and c.status = 'ACTIVE' and c.code in :codes");
        params.put("codes", codes);
        if (!search.isEmpty()) {
            filters.add("(locate(:search, lower(d.name)) > 0 or locate(:search, lower(d.nameEn)) > 0)");
            params.put("search", search);
        }
        if (min != null) {
            filters.add("coalesce(d.priceMaxVnd, d.priceMinVnd) >= :min"); params.put("min", min);
        }
        if (max != null) {
            filters.add("coalesce(d.priceMinVnd, d.priceMaxVnd) <= :max"); params.put("max", max);
        }
        if (search.length() >= 4 && page.getOffset() <= 1024) {
            int window = (int) Math.min(4096, Math.max(256, (page.getOffset() + page.getPageSize() + 1) * 4));
            var bounds = entityManager.createNativeQuery("select id from destinations order by id limit 1 offset :offset")
                    .setParameter("offset", window - 1).getResultList();
            if (bounds.isEmpty()) return slice(read(filters, params, page), page);
            var boundedFilters = new ArrayList<>(filters);
            boundedFilters.add("d.id <= :upperId");
            var boundedParams = new HashMap<>(params);
            boundedParams.put("upperId", ((Number) bounds.getFirst()).longValue());
            var prefix = read(boundedFilters, boundedParams, page);
            if (prefix.size() > page.getPageSize()) return slice(prefix, page);
            var ids = candidates.find(search);
            if (ids.isPresent()) {
                if (ids.get().isEmpty()) return new SliceImpl<>(List.of(), page, false);
                filters.add("d.id in :ids"); params.put("ids", ids.get());
            }
        }
        return slice(read(filters, params, page), page);
    }

    private List<Destination> read(List<String> filters, Map<String, Object> params, Pageable page) {
        var query = entityManager.createQuery("select d from Destination d join fetch d.category c where "
                + String.join(" and ", filters) + " order by d.id", Destination.class);
        params.forEach(query::setParameter);
        return query.setFirstResult(Math.toIntExact(page.getOffset())).setMaxResults(page.getPageSize() + 1).getResultList();
    }

    private static Slice<Destination> slice(List<Destination> rows, Pageable page) {
        boolean hasNext = rows.size() > page.getPageSize();
        return new SliceImpl<>(hasNext ? rows.subList(0, page.getPageSize()) : rows, page, hasNext);
    }
}
