package com.smarttravel.backend.features.itinerary.service;

import com.smarttravel.backend.features.destination.domain.Destination;
import com.smarttravel.backend.features.category.repository.CategoryRepository;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import com.smarttravel.backend.common.ResourceNotFoundException;
import com.smarttravel.backend.common.ResourceConflictException;
import com.smarttravel.backend.common.CurrentUser;
import com.smarttravel.backend.features.auth.domain.User;
import com.smarttravel.backend.features.auth.repository.UserRepository;
import com.smarttravel.backend.features.destination.repository.DestinationRepository;
import com.smarttravel.backend.features.itinerary.domain.Itinerary;
import com.smarttravel.backend.features.itinerary.dto.GenerateItineraryRequest;
import com.smarttravel.backend.features.itinerary.repository.ItineraryRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.smarttravel.backend.features.profile.repository.TravelerProfileRepository;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class TripGeneration {
    private final ItineraryRepository itineraryRepository;
    private final DestinationRepository destinationRepository;
    private final UserRepository userRepository;
    private final com.smarttravel.backend.features.category.service.CatalogPolicy catalog;
    private final SavedDestinationSelection savedDestinations;
    private final TripConstraints constraints;
    private final TripGenerationInput generationInput;
    private final RecommendationPlanner planner;
    private final TravelerProfileRepository profiles;

    private final CategoryRepository categories;
    private final TransactionTemplate transaction;

    public TripGeneration(ItineraryRepository itineraryRepository,
                            DestinationRepository destinationRepository,
                            UserRepository userRepository, com.smarttravel.backend.features.category.service.CatalogPolicy catalog,
                            SavedDestinationSelection savedDestinations, TripConstraints constraints, TripGenerationInput generationInput,
                            RecommendationPlanner planner, TravelerProfileRepository profiles,
                            CategoryRepository categories, PlatformTransactionManager manager) {
        this.itineraryRepository = itineraryRepository;
        this.destinationRepository = destinationRepository;
        this.userRepository = userRepository;
        this.catalog = catalog;
        this.savedDestinations = savedDestinations;
        this.constraints = constraints;
        this.generationInput = generationInput;
        this.planner = planner;
        this.profiles = profiles;
        this.categories = categories;
        this.transaction = new TransactionTemplate(manager);
    }

    private record Prepared(Itinerary trip, TripConstraints.Selection selection,
                            List<Destination> favorites, List<Destination> candidates) {}

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public Itinerary generate(String email, GenerateItineraryRequest request) {
        var prepared = Objects.requireNonNull(transaction.execute(status -> prepare(email, request)));
        if (prepared.selection() == null) return prepared.trip();
        var trip = prepared.trip();
        planner.plan(trip, prepared.candidates(), prepared.selection().required(), prepared.favorites(),
                prepared.selection().excludedIds(), trip.getPreferredCategoriesSnapshot());
        return transaction.execute(status -> commit(email, request, prepared));
    }

    private Prepared prepare(String userEmail, GenerateItineraryRequest request) {
        User user = userRepository.lockByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng: " + userEmail));

        CurrentUser.requireCurrentAccount(user);
        if (request.getStartDate() == null || request.getEndDate() == null) throw new IllegalArgumentException("Thiếu ngày chuyến đi");
        long daysBetween = ChronoUnit.DAYS.between(request.getStartDate(), request.getEndDate()) + 1;
        if (daysBetween < 1 || daysBetween > 7 || request.getTravelersCount() == null
                || request.getTravelersCount() < 1 || request.getTravelersCount() > 10
                || request.getMaxBudgetVnd() == null || request.getMaxBudgetVnd() <= 0
                || !List.of("relaxed", "balanced", "packed").contains(request.getPace())) {
            throw new IllegalArgumentException("Thông tin chuyến đi không hợp lệ");
        }
        int totalDays = (int) daysBetween;
        String input = generationInput.snapshot(request);
        if (request.getGenerationKey() != null) {
            var existing = itineraryRepository.findByUserIdAndGenerationKey(user.getId(), request.getGenerationKey());
            if (existing.isPresent()) {
                generationInput.verifyReplay(existing.get(), input);
                return new Prepared(existing.get(), null, List.of(), List.of());
            }
        }
        generationInput.validatePlanningWindow(request);
        List<String> preferred = request.getPreferredCategories() == null
                ? catalog.profilePreferences(profiles.findById(user.getId())
                        .map(com.smarttravel.backend.features.profile.domain.TravelerProfile::getPreferredCategories).orElse(List.of()))
                : catalog.preferences(request.getPreferredCategories());
        var selection = constraints.resolve(request);
        var favorites = savedDestinations.load(user.getId(), request.getFavoriteDestinationIds(), totalDays * 7);
        Itinerary itinerary = new Itinerary();
        itinerary.setUser(user);
        itinerary.setTitle(request.getTitle().trim());
        itinerary.setStartDate(request.getStartDate());
        itinerary.setEndDate(request.getEndDate());
        itinerary.setTotalDays(totalDays);
        itinerary.setTravelersCount(request.getTravelersCount());
        itinerary.setMaxBudgetVnd(request.getMaxBudgetVnd());
        itinerary.setPace(request.getPace());
        itinerary.setTransport(TripGenerationInput.transport(request));
        itinerary.setOriginName(TripGenerationInput.origin(request));
        itinerary.setOriginLatitude(request.getOriginLatitude());
        itinerary.setOriginLongitude(request.getOriginLongitude());
        itinerary.setPreferredCategoriesSnapshot(preferred);
        itinerary.setGenerationKey(request.getGenerationKey());
        itinerary.setGenerationInput(input);
        var candidates = new ArrayList<Destination>();
        Set<String> codes = new TreeSet<>(preferred.isEmpty()
                ? com.smarttravel.backend.features.category.service.CatalogPolicy.CODES : preferred);
        codes.add("FOOD");
        for (String code : codes) {
            candidates.addAll(destinationRepository.planningCandidates(code,
                    request.getMaxBudgetVnd() / request.getTravelersCount(), PageRequest.of(0, 40)));
        }
        return new Prepared(itinerary, selection, favorites, candidates);
    }

    private Itinerary commit(String email, GenerateItineraryRequest request, Prepared prepared) {
        var user = userRepository.lockByEmail(email).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản"));
        CurrentUser.requireCurrentAccount(user);
        var trip = prepared.trip();
        if (request.getGenerationKey() != null) {
            var existing = itineraryRepository.findByUserIdAndGenerationKey(user.getId(), request.getGenerationKey());
            if (existing.isPresent()) {
                generationInput.verifyReplay(existing.get(), trip.getGenerationInput());
                return existing.get();
            }
        }
        var selected = new TreeMap<Long, Destination>();
        prepared.selection().required().forEach(d -> selected.put(d.getId(), d));
        prepared.selection().excluded().forEach(d -> selected.put(d.getId(), d));
        prepared.favorites().forEach(d -> selected.put(d.getId(), d));
        trip.getDays().forEach(day -> day.getItems().forEach(item -> selected.put(item.getDestination().getId(), item.getDestination())));
        var categoryVersions = new TreeMap<Long, Long>();
        selected.values().forEach(d -> categoryVersions.put(d.getCategory().getId(), d.getCategory().getVersion()));
        selected.forEach((id, snapshot) -> {
            var current = destinationRepository.lockForPlanningValidation(id).orElseThrow(TripGeneration::changed);
            if (!Objects.equals(current.getVersion(), snapshot.getVersion()) || !"ACTIVE".equals(current.getStatus())
                    || !current.getCategory().getId().equals(snapshot.getCategory().getId())) throw changed();
        });
        categoryVersions.forEach((id, version) -> {
            var category = categories.lockForPlanningValidation(id).orElseThrow(TripGeneration::changed);
            if (!Objects.equals(category.getVersion(), version) || !"ACTIVE".equals(category.getStatus())) throw changed();
        });
        savedDestinations.load(user.getId(), request.getFavoriteDestinationIds(), trip.getTotalDays() * 7);
        trip.setUser(user);
        var created = itineraryRepository.saveAndFlush(trip);
        constraints.persist(created.getId(), prepared.selection());
        return created;
    }

    private static ResourceConflictException changed() {
        return new ResourceConflictException("Địa điểm đã thay đổi trong lúc tạo chuyến. Hãy tải lại và thử lại.");
    }
}
