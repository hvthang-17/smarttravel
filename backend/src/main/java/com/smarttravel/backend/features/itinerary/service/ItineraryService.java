package com.smarttravel.backend.features.itinerary.service;

import com.smarttravel.backend.features.itinerary.mapper.ItineraryMapper;
import com.smarttravel.backend.common.ResourceNotFoundException;
import com.smarttravel.backend.common.ResourceConflictException;
import com.smarttravel.backend.common.CurrentUser;
import org.springframework.security.access.AccessDeniedException;
import com.smarttravel.backend.features.auth.domain.User;
import com.smarttravel.backend.features.auth.repository.UserRepository;
import com.smarttravel.backend.features.destination.repository.DestinationRepository;
import com.smarttravel.backend.features.itinerary.domain.Itinerary;
import com.smarttravel.backend.features.itinerary.dto.GenerateItineraryRequest;
import com.smarttravel.backend.features.itinerary.dto.ItineraryResponseDto;
import com.smarttravel.backend.features.itinerary.dto.UpdateActivitiesRequest;
import com.smarttravel.backend.features.itinerary.repository.ItineraryRepository;
import com.smarttravel.backend.features.itinerary.dto.TripPage;
import com.smarttravel.backend.features.itinerary.dto.TripProfileStats;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import com.smarttravel.backend.features.profile.repository.TravelerProfileRepository;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class ItineraryService {

    private final ItineraryRepository itineraryRepository;
    private final DestinationRepository destinationRepository;
    private final UserRepository userRepository;
    private final TripConstraints constraints;
    private final ActivityEdit editing;
    private final TripGeneration generation;
    private final org.springframework.transaction.support.TransactionTemplate transaction;

    public ItineraryService(ItineraryRepository itineraryRepository, DestinationRepository destinationRepository,
                            UserRepository userRepository, TripConstraints constraints, ActivityEdit editing,
                            TripGeneration generation, org.springframework.transaction.PlatformTransactionManager manager) {
        this.itineraryRepository = itineraryRepository;
        this.destinationRepository = destinationRepository;
        this.userRepository = userRepository;
        this.constraints = constraints;
        this.editing = editing;
        this.generation = generation;
        this.transaction = new org.springframework.transaction.support.TransactionTemplate(manager);
    }

    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
    public Itinerary generateItinerary(String userEmail, GenerateItineraryRequest request) {
        return generation.generate(userEmail, request);
    }

    @Transactional(readOnly = true)
    public ItineraryResponseDto findGenerated(String email, String key) {
        com.smarttravel.backend.features.itinerary.domain.GenerationKey.require(key);
        var user = userRepository.findByEmail(email).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản"));
        CurrentUser.requireCurrentAccount(user);
        var trip = itineraryRepository.findByUserIdAndGenerationKey(user.getId(), key)
                .orElseThrow(() -> new ResourceNotFoundException("Chưa tìm thấy kết quả cho yêu cầu này"));
        return toPrivateDto(trip);
    }

    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
    public ItineraryResponseDto generateItineraryDto(String userEmail, GenerateItineraryRequest request) {
        Itinerary itinerary = generateItinerary(userEmail, request);
        return transaction.execute(status -> getItineraryDtoById(itinerary.getId()));
    }

    @Transactional(readOnly = true)
    public TripPage getUserItineraryPage(String userEmail, String status, int page, int size) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng: " + userEmail));
        CurrentUser.requireCurrentAccount(user);
        var result = itineraryRepository.findByUserIdAndStatusOrderByUpdatedAtDescIdDesc(user.getId(), status,
                listPage(page, size));
        return new TripPage(toPrivateDtos(result.getContent()), page, result.hasNext(), result.getTotalElements());
    }

    @Transactional(readOnly = true)
    public TripProfileStats profileStats(String email) {
        var user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản"));
        CurrentUser.requireCurrentAccount(user);
        var today = LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh"));
        return new TripProfileStats(itineraryRepository.countByUserIdAndStatus(user.getId(), "SAVED"),
                itineraryRepository.countByUserIdAndStatusAndEndDateBefore(user.getId(), "SAVED", today),
                itineraryRepository.countSavedDestinationNames(user.getId()));
    }

    @Transactional(readOnly = true)
    public Itinerary getItineraryById(Long id) {
        Itinerary itinerary = itineraryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lịch trình ID: " + id));
        requireAccess(itinerary, CurrentUser.email());
        return itinerary;
    }

    @Transactional(readOnly = true)
    public ItineraryResponseDto getItineraryDtoById(Long id) {
        Itinerary itinerary = getItineraryById(id);
        return toPrivateDto(itinerary);
    }

    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
    public Itinerary updateActivities(String userEmail, Long itineraryId, UpdateActivitiesRequest request) {
        return editing.update(userEmail, itineraryId, request);
    }

    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
    public ItineraryResponseDto updateActivitiesDto(String userEmail, Long itineraryId, UpdateActivitiesRequest request) {
        Itinerary updated = updateActivities(userEmail, itineraryId, request);
        return transaction.execute(status -> getItineraryDtoById(updated.getId()));
    }

    @Transactional(readOnly = true)
    public List<ItineraryResponseDto> getAllItineraryDtos(int page, int size) {
        if (!CurrentUser.isAdmin()) throw new AccessDeniedException("Admin required");
        return itineraryRepository.findByStatusNotOrderByUpdatedAtDescIdDesc("DRAFT", listPage(page, size)).stream().map(ItineraryMapper::toDto).toList();
    }

    @Transactional
    public ItineraryResponseDto saveDraft(Long id) {
        var trip = itineraryRepository.lockById(id).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lịch trình"));
        requireOwner(trip, CurrentUser.email());
        if ("SAVED".equals(trip.getStatus())) return toPrivateDto(trip);
        if (!"DRAFT".equals(trip.getStatus())) throw new ResourceConflictException("Chỉ có thể lưu bản nháp");
        trip.setStatus("SAVED");
        trip.setUpdatedAt(Instant.now());
        return toPrivateDto(itineraryRepository.saveAndFlush(trip));
    }

    private static PageRequest listPage(int page, int size) {
        if (page < 0 || page > 100_000 || size < 1 || size > 100) {
            throw new IllegalArgumentException("Trang hoặc kích thước trang không hợp lệ");
        }
        return PageRequest.of(page, size);
    }

    List<ItineraryResponseDto> toPrivateDtos(List<Itinerary> trips) {
        var rules = constraints.readAll(trips.stream().map(Itinerary::getId).toList());
        return trips.stream().map(trip -> toPrivateDto(trip, rules.getOrDefault(trip.getId(), List.of()))).toList();
    }

    ItineraryResponseDto toPrivateDto(Itinerary itinerary) {
        return toPrivateDto(itinerary, constraints.read(itinerary.getId()));
    }

    private ItineraryResponseDto toPrivateDto(Itinerary itinerary, List<ItineraryResponseDto.ConstraintDto> rules) {
        var dto = ItineraryMapper.toDto(itinerary);
        dto.setConstraints(rules);
        dto.setOriginName(itinerary.getOriginName());
        dto.setOriginLatitude(itinerary.getOriginLatitude());
        dto.setOriginLongitude(itinerary.getOriginLongitude());
        dto.setPreferredCategories(itinerary.getPreferredCategoriesSnapshot());
        return dto;
    }

    private void requireAccess(Itinerary itinerary, String email) {
        if (CurrentUser.isAdmin() && !"DRAFT".equals(itinerary.getStatus())) return;
        requireOwner(itinerary, email);
    }

    static void requireOwner(Itinerary itinerary, String email) {
        if (!itinerary.getUser().getEmail().equals(email)) throw new AccessDeniedException("Bạn không có quyền truy cập lịch trình này");
        CurrentUser.requireCurrentAccount(itinerary.getUser());
    }
}
