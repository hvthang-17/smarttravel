package com.smarttravel.backend.features.itinerary.service;

import com.smarttravel.backend.common.ResourceConflictException;
import com.smarttravel.backend.common.ResourceNotFoundException;
import com.smarttravel.backend.features.destination.domain.Destination;
import com.smarttravel.backend.features.destination.repository.DestinationRepository;
import com.smarttravel.backend.features.itinerary.domain.*;
import com.smarttravel.backend.features.itinerary.dto.UpdateActivitiesRequest;
import com.smarttravel.backend.features.itinerary.repository.ItineraryRepository;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import java.time.Instant;
import java.util.*;

@Service
public class ActivityEdit {
    private final ItineraryRepository trips;
    private final DestinationRepository destinations;
    private final TripConstraints constraints;
    private final ItineraryCalculation calculation;
    private final EntityManager entityManager;
    private final TransactionTemplate read;
    private final TransactionTemplate write;

    public ActivityEdit(ItineraryRepository trips, DestinationRepository destinations, TripConstraints constraints,
                        ItineraryCalculation calculation, EntityManager entityManager, PlatformTransactionManager manager) {
        this.trips = trips;
        this.destinations = destinations;
        this.constraints = constraints;
        this.calculation = calculation;
        this.entityManager = entityManager;
        read = new TransactionTemplate(manager); read.setReadOnly(true);
        write = new TransactionTemplate(manager);
    }

    private record Prepared(Itinerary trip, Set<Long> routeDays, Set<ActivityRoutes.Leg> routeLegs) {}
    private record Stop(Long destination, String latitude, String longitude) {}

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public Itinerary update(String email, long id, UpdateActivitiesRequest request) {
        var prepared = Objects.requireNonNull(read.execute(status -> prepare(email, id, request)));
        calculation.recalculateAffected(prepared.trip(), prepared.routeLegs());
        return write.execute(status -> commit(email, id, request, prepared));
    }

    private Prepared prepare(String email, long id, UpdateActivitiesRequest request) {
        var trip = trips.findById(id).orElseThrow(() -> missing(id));
        ItineraryService.requireOwner(trip, email);
        trip.getDays().forEach(day -> day.getItems().size());
        var replacements = new HashMap<Long, Destination>();
        for (var day : request.getDays()) {
            for (var item : day.getItems()) {
                if (item.getDestinationId() != null && !replacements.containsKey(item.getDestinationId())) {
                    destinations.findById(item.getDestinationId()).ifPresent(d -> replacements.put(d.getId(), d));
                }
            }
        }
        entityManager.clear();
        var routes = ActivityRoutes.snapshot(trip);
        var previous = TripConstraints.activityIds(trip);
        var changed = ItineraryEditor.apply(trip, request, destination -> Optional.ofNullable(replacements.get(destination)), () -> {});
        constraints.verifyActivities(trip, previous);
        return new Prepared(trip, request.isRecalculateAll() ? null : changed, ActivityRoutes.affected(trip, routes, request));
    }

    private Itinerary commit(String email, long id, UpdateActivitiesRequest request, Prepared prepared) {
        var trip = trips.lockById(id).orElseThrow(() -> missing(id));
        ItineraryService.requireOwner(trip, email);
        var previous = TripConstraints.activityIds(trip);
        var routes = ActivityRoutes.snapshot(trip);
        var changed = ItineraryEditor.apply(trip, request, destinations, trips::flush);
        constraints.verifyActivities(trip, previous);
        Set<Long> routeDays = request.isRecalculateAll() ? null : changed;
        if (!Objects.equals(routeDays, prepared.routeDays())) throw changedRoute();
        if (!ActivityRoutes.affected(trip, routes, request).equals(prepared.routeLegs())) throw changedRoute();
        for (var day : trip.getDays()) {
            if (routeDays != null && !routeDays.contains(day.getId())) continue;
            var calculated = prepared.trip().getDays().stream().filter(d -> d.getId().equals(day.getId())).findFirst().orElseThrow(ActivityEdit::changedRoute);
            if (!path(day).equals(path(calculated))
                    || !ActivityRoutes.path(trip, day).equals(ActivityRoutes.path(prepared.trip(), calculated))) throw changedRoute();
            var target = ordered(day); var source = ordered(calculated);
            for (int index = 0; index < target.size(); index++) {
                var item = target.get(index); var result = source.get(index);
                if (!prepared.routeLegs().contains(new ActivityRoutes.Leg(day.getId(), item.getSequenceOrder()))) continue;
                item.setRouteSource(result.getRouteSource());
                item.setRoutePolyline(result.getRoutePolyline());
                item.setTravelDistanceM(result.getTravelDistanceM());
                item.setTravelDurationSeconds(result.getTravelDurationSeconds());
            }
        }
        calculation.recalculate(trip, Set.of());
        ItineraryEditWarnings.refresh(trip, constraints.read(id));
        trip.setUpdatedAt(Instant.now());
        return trips.saveAndFlush(trip);
    }

    private static List<ItineraryItem> ordered(ItineraryDay day) {
        return day.getItems().stream().sorted(Comparator.comparing(ItineraryItem::getSequenceOrder)).toList();
    }

    private static List<Stop> path(ItineraryDay day) {
        return ordered(day).stream().map(i -> new Stop(i.getDestination() == null ? null : i.getDestination().getId(),
                coordinate(i.getLatitude()), coordinate(i.getLongitude()))).toList();
    }

    private static String coordinate(java.math.BigDecimal value) {
        return value == null ? null : value.stripTrailingZeros().toPlainString();
    }

    private static ResourceNotFoundException missing(long id) {
        return new ResourceNotFoundException("Không tìm thấy lịch trình ID: " + id);
    }

    private static ResourceConflictException changedRoute() {
        return new ResourceConflictException("Địa điểm đã thay đổi trong lúc tính tuyến đường. Hãy tải lại và thử lại.");
    }
}
