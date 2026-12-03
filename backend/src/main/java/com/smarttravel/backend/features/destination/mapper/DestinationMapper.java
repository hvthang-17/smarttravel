package com.smarttravel.backend.features.destination.mapper;

import com.fasterxml.jackson.core.JsonProcessingException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.smarttravel.backend.features.destination.domain.Destination;
import com.smarttravel.backend.features.destination.dto.DestinationDto;
import com.smarttravel.backend.features.destination.service.OpeningHours;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class DestinationMapper {
    private static final Logger LOG = LoggerFactory.getLogger(DestinationMapper.class);
    private final ObjectMapper objectMapper;

    public DestinationMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public DestinationDto toDto(Destination entity) {
        DestinationDto dto = new DestinationDto();
        dto.setId(entity.getId());
        dto.setVersion(entity.getVersion());
        dto.setName(entity.getName());
        dto.setNameEn(entity.getNameEn());
        dto.setFeaturedReason(entity.getFeaturedReason());
        dto.setDescriptionEn(entity.getDescriptionEn());
        dto.setVisitDurationMinutes(entity.getVisitDurationMinutes());
        if (entity.getCategory() != null) {
            dto.setSuggestedVisitDurationMinutes(entity.suggestedVisitDurationMinutes());
        }
        if (entity.getCategory() != null) {
            dto.setCategoryId(entity.getCategory().getId());
            dto.setCategory(entity.getCategory().getName());
            dto.setCategoryCode(entity.getCategory().getCode());
            dto.setCategoryNameEn(entity.getCategory().getNameEn());
            dto.setCategoryIcon(entity.getCategory().getIcon());
            dto.setCategoryColor(entity.getCategory().getColorHex());
        }
        dto.setDescription(entity.getDescription());
        dto.setAddress(entity.getAddress());
        dto.setOpeningHours(OpeningHours.display(entity.getOpeningHours()));
        dto.setOpeningSchedule(OpeningHours.tree(entity.getOpeningHours()));
        dto.setPhone(entity.getPhone());
        dto.setWebsite(entity.getWebsite());
        dto.setImageUrl(entity.getImageUrl());
        dto.setSubImages(parseSubImages(entity.getId(), entity.getSubImages()));
        dto.setRating(entity.getRating());
        dto.setReviewCount(entity.getReviewCount());
        dto.setOsmId(entity.getOsmId());
        dto.setLatitude(entity.getLatitude());
        dto.setLongitude(entity.getLongitude());
        dto.setPriceMinVnd(entity.getPriceMinVnd());
        dto.setPriceMaxVnd(entity.getPriceMaxVnd());
        dto.setStatus(entity.getStatus());
        return dto;
    }

    private List<String> parseSubImages(Long destinationId, String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            var value = objectMapper.reader().with(DeserializationFeature.FAIL_ON_TRAILING_TOKENS).readTree(json);
            if (value != null && value.isArray()) {
                var urls = new ArrayList<String>();
                for (var item : value) {
                    if (!item.isTextual()) return invalidGallery(destinationId);
                    urls.add(item.textValue());
                }
                return List.copyOf(urls);
            }
        } catch (JsonProcessingException ex) {
            return invalidGallery(destinationId);
        }
        return invalidGallery(destinationId);
    }

    private static List<String> invalidGallery(Long destinationId) {
        LOG.warn("Invalid gallery data for destination id={}", destinationId);
        return null;
    }

    public String serializeSubImages(List<String> list) {
        if (list == null || list.isEmpty()) return null;
        try {
            return objectMapper.writeValueAsString(list);
        } catch (JsonProcessingException ex) {
            LOG.error("Could not serialize destination gallery: {}", ex.getClass().getSimpleName());
            throw new IllegalStateException("Could not serialize destination gallery", ex);
        }
    }
}
