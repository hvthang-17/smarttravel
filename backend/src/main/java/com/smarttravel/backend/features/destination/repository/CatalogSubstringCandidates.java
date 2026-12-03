package com.smarttravel.backend.features.destination.repository;

import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
public class CatalogSubstringCandidates {
    private static final int MAX_IDS = 2048;
    private final EntityManager entityManager;
    private volatile Integer tokenSize;

    public CatalogSubstringCandidates(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    public Optional<List<Long>> find(String search) {
        if (search.length() < 2) return Optional.empty();
        if (tokenSize == null) tokenSize = ((Number) entityManager.createNativeQuery("select @@ngram_token_size").getSingleResult()).intValue();
        if (tokenSize != 2) return Optional.empty();
        var grams = new ArrayList<String>();
        for (int i = 0; i < search.length() - 1; i++) {
            String gram = search.substring(i, i + 2);
            if (gram.matches("[a-z0-9]{2}") && !grams.contains(gram)) grams.add(gram);
        }
        if (grams.isEmpty()) return Optional.empty();
        var exceptionalRows = entityManager.createNativeQuery("select id from destinations where substring_requires_scan = 1")
                .setMaxResults(MAX_IDS + 1).getResultList();
        if (exceptionalRows.size() > MAX_IDS) return Optional.empty();
        var probes = new LinkedHashSet<>(List.of(grams.getLast(), grams.getFirst(), grams.get(grams.size() / 2)));
        List<Long> best = null;
        for (String probe : probes) {
            var rows = entityManager.createNativeQuery("select id from destinations where match(name,address,description) against (:probe in boolean mode)")
                    .setParameter("probe", probe).setMaxResults(MAX_IDS + 1).getResultList();
            if (rows.size() <= MAX_IDS && (best == null || rows.size() < best.size())) {
                best = new ArrayList<>();
                for (Object row : rows) best.add(((Number) row).longValue());
                if (best.size() <= 32) break;
            }
        }
        if (best == null) return Optional.empty();
        var combined = new LinkedHashSet<>(best);
        for (Object row : exceptionalRows) combined.add(((Number) row).longValue());
        return combined.size() > MAX_IDS ? Optional.empty() : Optional.of(new ArrayList<>(combined));
    }
}
