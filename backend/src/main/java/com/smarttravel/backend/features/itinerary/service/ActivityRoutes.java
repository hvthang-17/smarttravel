package com.smarttravel.backend.features.itinerary.service;

import com.smarttravel.backend.features.itinerary.domain.*;
import com.smarttravel.backend.features.itinerary.dto.UpdateActivitiesRequest;
import java.math.BigDecimal;
import java.util.*;

final class ActivityRoutes {
    record Leg(Long dayId, int sequence) {}
    record Edge(String from, String to, String transport) {}

    private ActivityRoutes() {}

    static Map<ItineraryItem, Edge> snapshot(Itinerary trip) {
        var result = new IdentityHashMap<ItineraryItem, Edge>();
        for (var day : trip.getDays()) result.putAll(edges(trip, day));
        return result;
    }

    static Set<Leg> affected(Itinerary trip, Map<ItineraryItem, Edge> before, UpdateActivitiesRequest request) {
        var result = new HashSet<Leg>();
        for (var day : trip.getDays()) {
            boolean force = request.isRecalculateAll() || request.getDays().stream().anyMatch(update ->
                    update.isRecalculateRoute() && (update.getDayId() != null
                            ? update.getDayId().equals(day.getId()) : Objects.equals(update.getDayNumber(), day.getDayNumber())));
            edges(trip, day).forEach((item, edge) -> {
                if (force || !edge.equals(before.get(item))) result.add(new Leg(day.getId(), item.getSequenceOrder()));
            });
        }
        return Set.copyOf(result);
    }

    static List<Edge> path(Itinerary trip, ItineraryDay day) {
        var edges = edges(trip, day);
        return ordered(day).stream().map(edges::get).toList();
    }

    private static Map<ItineraryItem, Edge> edges(Itinerary trip, ItineraryDay day) {
        var result = new IdentityHashMap<ItineraryItem, Edge>();
        boolean dayOrigin = day.getOriginLatitude() != null && day.getOriginLongitude() != null;
        String previous = point(dayOrigin ? day.getOriginLatitude() : trip.getOriginLatitude(),
                dayOrigin ? day.getOriginLongitude() : trip.getOriginLongitude());
        for (var item : ordered(day)) {
            String next = point(item.getLatitude(), item.getLongitude());
            result.put(item, new Edge(previous, next, trip.getTransport()));
            previous = next;
        }
        return result;
    }

    private static List<ItineraryItem> ordered(ItineraryDay day) {
        return day.getItems().stream().sorted(Comparator.comparing(ItineraryItem::getSequenceOrder)).toList();
    }

    private static String point(BigDecimal latitude, BigDecimal longitude) {
        var point = RecommendationSchedule.coordinate(latitude, longitude);
        return point == null ? null : point.coordinate();
    }
}
