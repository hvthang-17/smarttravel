package com.smarttravel.backend.features.itinerary.service;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import com.smarttravel.backend.TestDatabaseGuard;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.*;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import java.net.InetSocketAddress;
import java.time.*;
import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@ContextConfiguration(initializers = TestDatabaseGuard.class)
class GraphHopperTripFlowTest {
    private static final AtomicInteger calls = new AtomicInteger();
    private static final HttpServer provider = startProvider();
    @Autowired TestRestTemplate http;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate db;
    @MockitoSpyBean GraphHopperRouting routing;

    private static HttpServer startProvider() {
        try {
            var server = HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
            server.createContext("/route", exchange -> {
                try (exchange) {
                    var mapper = new ObjectMapper();
                    var input = mapper.readTree(exchange.getRequestBody());
                    int count = calls.incrementAndGet();
                    var bytes = mapper.writeValueAsBytes(Map.of("paths",List.of(Map.of("distance",1000+count,
                            "time",1000,"points_encoded",false,"points",Map.of("type","LineString","coordinates",input.path("points"))))));
                    exchange.getResponseHeaders().set("Content-Type","application/json");
                    exchange.sendResponseHeaders(200,bytes.length); exchange.getResponseBody().write(bytes);
                }
            });
            server.start(); return server;
        } catch (java.io.IOException error) { throw new java.io.UncheckedIOException(error); }
    }
    @DynamicPropertySource static void properties(DynamicPropertyRegistry registry) {
        registry.add("app.routing.provider",() -> "graphhopper");
        registry.add("app.routing.graphhopper.endpoint",() -> "http://127.0.0.1:"+provider.getAddress().getPort());
        registry.add("app.routing.graphhopper.api-key",() -> "test-key");
        registry.add("app.routing.graphhopper.min-interval-ms",() -> 40);
        registry.add("app.routing.requests-per-minute",() -> 1000);
    }
    @AfterAll static void stopProvider() { provider.stop(0); }

    private ResponseEntity<String> call(String token,HttpMethod method,String path,Object body) {
        var headers=new HttpHeaders(); if(token!=null) headers.setBearerAuth(token);
        return http.exchange("/api/v1"+path,method,new HttpEntity<>(body,headers),String.class);
    }
    private JsonNode data(ResponseEntity<String> response,int status) throws Exception {
        assertEquals(status,response.getStatusCode().value(),response::getBody);
        return json.readTree(response.getBody()).path("data");
    }
    private String register() throws Exception {
        return data(call(null,HttpMethod.POST,"/auth/register",Map.of("email","gh05-"+UUID.randomUUID()+"@example.test",
                "password","StrongPass123!","fullName","GraphHopper traveler")),200).path("token").asText();
    }
    private ObjectNode edit(JsonNode trip) {
        var body=json.createObjectNode(); body.put("version",trip.path("version").asInt());
        var day=trip.path("days").get(0); var update=body.putArray("days").addObject();
        update.put("dayId",day.path("id").asLong()); var items=update.putArray("items");
        for(var old:day.path("items")) {
            var item=items.addObject(); item.put("id",old.path("id").asLong());
            item.put("sequenceOrder",old.path("sequenceOrder").asInt());
        }
        return body;
    }
    private void sameRoute(JsonNode before,JsonNode after) {
        for(String field:List.of("routeSource","routePolyline","travelDistanceKm","travelMinutes"))
            assertEquals(before.path(field),after.path(field),field);
    }

    @Test void generationAndSelectiveEditUseGraphHopperOutsideTransactionsAndKeepOwnershipVersionAndTotals() throws Exception {
        doAnswer(invocation -> {
            assertFalse(TransactionSynchronizationManager.isActualTransactionActive());
            return invocation.callRealMethod();
        }).when(routing).directions(any(),any(),anyString(),anyBoolean(),anyLong());
        try {
            String token=register(); var date=LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).plusDays(10);
            var input=new HashMap<String,Object>();
            input.putAll(Map.of("title","GH flow","startDate",date.toString(),"endDate",date.plusDays(1).toString(),
                    "pace","balanced","travelersCount",2,"maxBudgetVnd",5000000,"transport","car",
                    "originLatitude",16.05,"originLongitude",108.2));
            input.put("preferredCategories",List.of("BEACH"));
            var trip=data(call(token,HttpMethod.POST,"/itineraries/generate",input),200);
            long id=trip.path("id").asLong(); assertTrue(calls.get()>0);
            assertEquals("PROVIDER",trip.path("days").get(0).path("items").get(0).path("routeSource").asText());
            int beforeCalls=calls.get();
            var note=edit(trip); ((ObjectNode)note.path("days").get(0).path("items").get(0)).put("notes","Keep route");
            var noted=data(call(token,HttpMethod.PUT,"/itineraries/"+id+"/activities",note),200);
            assertEquals(beforeCalls,calls.get());
            for(int i=0;i<trip.path("days").get(0).path("items").size();i++)
                sameRoute(trip.path("days").get(0).path("items").get(i),noted.path("days").get(0).path("items").get(i));
            assertEquals(409,call(token,HttpMethod.PUT,"/itineraries/"+id+"/activities",note).getStatusCode().value());
            assertEquals(403,call(register(),HttpMethod.PUT,"/itineraries/"+id+"/activities",edit(noted)).getStatusCode().value());
            assertEquals(beforeCalls,calls.get());
            long category=db.queryForObject("select id from categories where code='BEACH'",Long.class);
            String marker="GH05 "+UUID.randomUUID();
            db.update("insert into destinations(name,category_id,latitude,longitude,price_min_vnd,price_max_vnd,visit_duration_minutes) values(?,?,16.055,108.255,1234,1234,45)",marker,category);
            long replacement=db.queryForObject("select id from destinations where name=?",Long.class,marker);
            var change=edit(noted); ((ObjectNode)change.path("days").get(0).path("items").get(1)).put("destinationId",replacement);
            var updated=data(call(token,HttpMethod.PUT,"/itineraries/"+id+"/activities",change),200);
            assertEquals(2,calls.get()-beforeCalls);
            var oldItems=noted.path("days").get(0).path("items"); var newItems=updated.path("days").get(0).path("items");
            sameRoute(oldItems.get(0),newItems.get(0));
            for(int i=3;i<oldItems.size();i++) sameRoute(oldItems.get(i),newItems.get(i));
            assertEquals(noted.path("days").get(1),updated.path("days").get(1));
            long total=0; for(var day:updated.path("days")) for(var item:day.path("items")) total+=item.path("estimatedCostVnd").asLong();
            assertEquals(total,updated.path("totalEstimatedCost").asLong());
            var reopened=data(call(token,HttpMethod.GET,"/itineraries/"+id,null),200);
            assertEquals(updated.path("days"),reopened.path("days"));
            assertEquals(updated.path("totalEstimatedCost"),reopened.path("totalEstimatedCost"));
            int beforeSave=calls.get();
            var saved=data(call(token,HttpMethod.PUT,"/itineraries/"+id+"/save",null),200);
            assertEquals("SAVED",saved.path("status").asText());
            reopened=data(call(token,HttpMethod.GET,"/itineraries/"+id,null),200);
            assertEquals(updated.path("days"),reopened.path("days"));
            assertEquals(updated.path("totalEstimatedCost"),reopened.path("totalEstimatedCost"));
            assertEquals(beforeSave,calls.get());
        } finally { reset(routing); }
    }
}
