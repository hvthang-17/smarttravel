package com.smarttravel.backend.features.itinerary.service;

import com.smarttravel.backend.features.itinerary.domain.*;
import com.smarttravel.backend.features.itinerary.dto.UpdateActivitiesRequest;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.util.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class ActivityRoutesTest {
    private Itinerary trip() {
        var trip = new Itinerary(); trip.setTransport("car"); trip.setTravelersCount(2);
        trip.setOriginLatitude(new BigDecimal("16.0")); trip.setOriginLongitude(new BigDecimal("108.0"));
        for (int dayNumber=1;dayNumber<=2;dayNumber++) {
            var day = new ItineraryDay(); day.setId((long)dayNumber); day.setDayNumber(dayNumber); day.setItinerary(trip);
            for (int sequence=1;sequence<=4;sequence++) {
                var item = item(day,sequence); item.setId(dayNumber*10L+sequence); day.getItems().add(item);
            }
            trip.getDays().add(day);
        }
        return trip;
    }
    private ItineraryItem item(ItineraryDay day,int sequence) {
        var item = new ItineraryItem(); item.setDay(day); item.setSequenceOrder(sequence);
        item.setLatitude(new BigDecimal("16.0")); item.setLongitude(new BigDecimal("108."+sequence));
        item.setRouteSource("PROVIDER"); item.setRoutePolyline("old-"+sequence);
        item.setTravelDistanceM(100); item.setTravelDurationSeconds(60);
        item.setUnitPriceVnd(1000L); item.setUpperPriceKnown(true); return item;
    }
    private UpdateActivitiesRequest request() {
        var request = new UpdateActivitiesRequest(); request.setDays(List.of()); return request;
    }
    private Set<ActivityRoutes.Leg> legs(int... orders) {
        var result = new HashSet<ActivityRoutes.Leg>();
        for (int order:orders) result.add(new ActivityRoutes.Leg(1L,order));
        return result;
    }
    @Test void replacingMiddlePointRecalculatesIncomingAndOutgoingOnlyAndTotalsAllDays() {
        var trip = trip(); var before = ActivityRoutes.snapshot(trip);
        trip.getDays().getFirst().getItems().get(1).setLongitude(new BigDecimal("109.0"));
        var affected = ActivityRoutes.affected(trip,before,request()); assertThat(affected).isEqualTo(legs(2,3));
        var routing = mock(OsrmRouting.class);
        when(routing.directions(any(),any(),eq("car"),anyBoolean(),anyLong())).thenReturn(new OsrmRouting.Leg(777,99,"new","PROVIDER"));
        new ItineraryCalculation(routing).recalculateAffected(trip,affected);
        verify(routing,times(2)).directions(any(),any(),eq("car"),anyBoolean(),anyLong());
        assertThat(trip.getDays().getFirst().getItems()).extracting(ItineraryItem::getRoutePolyline)
                .containsExactly("old-1","new","new","old-4");
        assertThat(trip.getDays().get(1).getItems()).extracting(ItineraryItem::getRoutePolyline)
                .containsExactly("old-1","old-2","old-3","old-4");
        assertThat(trip.getTotalEstimatedCost()).isEqualTo(16000L);
    }
    @Test void deletingMiddlePointOnlyChangesSuccessorAndDeletingLastChangesNothing() {
        var trip = trip(); var day = trip.getDays().getFirst(); var before = ActivityRoutes.snapshot(trip);
        day.getItems().remove(1); day.getItems().get(1).setSequenceOrder(2); day.getItems().get(2).setSequenceOrder(3);
        assertThat(ActivityRoutes.affected(trip,before,request())).isEqualTo(legs(2));
        before = ActivityRoutes.snapshot(trip); day.getItems().removeLast();
        assertThat(ActivityRoutes.affected(trip,before,request())).isEmpty();
    }
    @Test void insertingPointChangesNewLegAndSuccessorOnly() {
        var trip = trip(); var day=trip.getDays().getFirst(); var before=ActivityRoutes.snapshot(trip);
        day.getItems().forEach(i -> { if(i.getSequenceOrder()>=2)i.setSequenceOrder(i.getSequenceOrder()+1); });
        var added=item(day,2); added.setLongitude(new BigDecimal("109.0")); day.getItems().add(added);
        assertThat(ActivityRoutes.affected(trip,before,request())).isEqualTo(legs(2,3));
    }
    @Test void swappingAdjacentPointsChangesThreeEdgesOnly() {
        var trip=trip(); var day=trip.getDays().getFirst(); var before=ActivityRoutes.snapshot(trip);
        day.getItems().get(1).setSequenceOrder(3); day.getItems().get(2).setSequenceOrder(2);
        assertThat(ActivityRoutes.affected(trip,before,request())).isEqualTo(legs(2,3,4));
    }
    @Test void notesTimeDurationAndCoordinateScaleKeepRouteWhileOriginAndTransportChangeIt() {
        var trip=trip(); var day=trip.getDays().getFirst(); var before=ActivityRoutes.snapshot(trip);
        var first=day.getItems().getFirst(); first.setNotes("new"); first.setStartTime(java.time.LocalTime.NOON);
        first.setDurationMinutes(99); first.setLatitude(new BigDecimal("16.000"));
        assertThat(ActivityRoutes.affected(trip,before,request())).isEmpty();
        trip.setOriginLongitude(new BigDecimal("109"));
        assertThat(ActivityRoutes.affected(trip,before,request())).containsExactlyInAnyOrder(
                new ActivityRoutes.Leg(1L,1),new ActivityRoutes.Leg(2L,1));
        trip.setTransport("walking"); assertThat(ActivityRoutes.affected(trip,before,request())).hasSize(8);
    }
    @Test void explicitRefreshRecalculatesWholeRequestedDayOrTrip() {
        var trip=trip(); var before=ActivityRoutes.snapshot(trip); var request=request();
        var day=new UpdateActivitiesRequest.DayUpdateDto(); day.setDayId(1L); day.setRecalculateRoute(true);
        request.setDays(List.of(day)); assertThat(ActivityRoutes.affected(trip,before,request)).isEqualTo(legs(1,2,3,4));
        request.setRecalculateAll(true); assertThat(ActivityRoutes.affected(trip,before,request)).hasSize(8);
    }
    @Test void missingCoordinatesDoNotConnectAcrossTheMissingStop() {
        var trip=trip(); var day=trip.getDays().getFirst(); var before=ActivityRoutes.snapshot(trip);
        day.getItems().get(1).setLatitude(null);
        var affected=ActivityRoutes.affected(trip,before,request()); assertThat(affected).isEqualTo(legs(2,3));
        var routing=mock(OsrmRouting.class); new ItineraryCalculation(routing).recalculateAffected(trip,affected);
        verify(routing).enrichmentDeadline();
        verifyNoMoreInteractions(routing);
        assertThat(day.getItems().get(1).getRouteSource()).isEqualTo("UNKNOWN");
        assertThat(day.getItems().get(2).getRouteSource()).isEqualTo("UNKNOWN");
    }
}
