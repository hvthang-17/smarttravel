package com.smarttravel.backend.features.destination.repository;

import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Repository;
import java.util.*;

@Repository
public class DiscoverySubstringCandidates {
    private static final int MAX_IDS = 256;
    private final EntityManager entityManager;
    private volatile Integer tokenSize;

    public DiscoverySubstringCandidates(EntityManager entityManager) { this.entityManager = entityManager; }

    public Optional<List<Long>> find(String search) {
        if (search.length() < 4) return Optional.empty();
        if (tokenSize == null) tokenSize = ((Number) entityManager.createNativeQuery("select @@ngram_token_size").getSingleResult()).intValue();
        if (tokenSize != 2) return Optional.empty();
        var grams = new ArrayList<String>();
        for (int index = 0; index < search.length() - 1; index++) {
            var gram = search.substring(index, index + 2);
            if (gram.matches("[a-z0-9]{2}") && !grams.contains(gram)) grams.add(gram);
        }
        if (grams.isEmpty()) return Optional.empty();
        var exceptional = entityManager.createNativeQuery("select id from destinations where discovery_requires_scan = 1")
                .setMaxResults(MAX_IDS + 1).getResultList();
        if (exceptional.size() > MAX_IDS) return Optional.empty();
        var probes = new LinkedHashSet<>(List.of(grams.getLast(), grams.getFirst(), grams.get(grams.size() / 2)));
        List<Long> best = null;
        for (var probe : probes) {
            var rows = entityManager.createNativeQuery("select id from destinations where match(name,name_en) against (:probe in boolean mode)")
                    .setParameter("probe", probe).setMaxResults(MAX_IDS + 1).getResultList();
            if (rows.size() <= MAX_IDS && (best == null || rows.size() < best.size())) {
                best = new ArrayList<>();
                for (var row : rows) best.add(((Number) row).longValue());
                if (best.size() <= 32) break;
            }
        }
        if (best == null) return Optional.empty();
        var ids = new LinkedHashSet<>(best);
        for (var row : exceptional) ids.add(((Number) row).longValue());
        return ids.size() > MAX_IDS ? Optional.empty() : Optional.of(new ArrayList<>(ids));
    }
}
