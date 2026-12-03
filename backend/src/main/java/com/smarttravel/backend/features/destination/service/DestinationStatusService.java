package com.smarttravel.backend.features.destination.service;

import com.smarttravel.backend.features.destination.mapper.DestinationMapper;
import com.smarttravel.backend.common.ResourceNotFoundException;
import com.smarttravel.backend.features.audit.service.AuditService;
import com.smarttravel.backend.features.category.service.CatalogPolicy;
import com.smarttravel.backend.features.destination.domain.Destination;
import com.smarttravel.backend.features.destination.dto.DestinationDto;
import com.smarttravel.backend.features.destination.repository.DestinationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DestinationStatusService {
    private final DestinationRepository destinations;
    private final DestinationMapper mapper;
    private final AuditService audit;
    private final DestinationRatings ratings;

    public DestinationStatusService(DestinationRepository destinations, DestinationMapper mapper, AuditService audit, DestinationRatings ratings) {
        this.destinations = destinations;
        this.mapper = mapper;
        this.audit = audit;
        this.ratings = ratings;
    }

    @Transactional
    public DestinationDto updateStatus(Long id, com.smarttravel.backend.common.CatalogStatusRequest request) {
        Destination existing = destinations.lockForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Destination", "id", id));
        if ("ACTIVE".equals(request.status()) && !CatalogPolicy.available(existing.getCategory())) {
            throw new com.smarttravel.backend.common.ResourceConflictException("Cần khôi phục danh mục trước khi hiện địa điểm");
        }
        String before = existing.getStatus();
        existing.setStatus(request.status());
        Destination saved = destinations.saveAndFlush(existing);
        audit.record("DESTINATION", id, "STATUS", java.util.Map.of("before", before, "status", saved.getStatus()));
        return ratings.enrich(java.util.List.of(mapper.toDto(saved))).getFirst();
    }

}
