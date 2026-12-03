package com.smarttravel.backend;

import com.smarttravel.backend.features.destination.repository.DestinationCatalogRead;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@ContextConfiguration(initializers = TestDatabaseGuard.class)
class CatalogSubstringSearchTest {
    @Autowired JdbcTemplate db;
    @Autowired DestinationCatalogRead catalog;
    @Autowired PlatformTransactionManager transactions;

    @Test void indexedCandidatesPreserveLiteralSubstringMatchesAndTrackChanges() {
        long category = db.queryForObject("select id from categories where code='FOOD'", Long.class);
        String prefix = "substring-" + UUID.randomUUID();
        var names = List.of("banana", "bánh mì", "theatre", "inside", "x%_y", "ab-cd", "café", "cafe\u0301", "Straße", "æble", "œuvre", "①ab", "😀ab", "qwertyzz901");
        try {
            for (String name : names) db.update("insert into destinations(name,address,description,category_id,status,latitude,longitude) values(?,?,?,?, 'ACTIVE',16.05,108.2)", prefix, name, name, category);
            for (String term : List.of("an", "ba", "the", "in", "%_", "ab-c", "cafe", "café", "fe", "strasse", "ae", "oe", "ab", "zz901", "1", "😀", "xyz-nonexistent")) {
                var expected = db.queryForList("select id from destinations where locate(?,lower(name))>0 or locate(?,lower(address))>0 or locate(?,lower(description))>0 order by id", Long.class, term, term, term);
                var actual = new TransactionTemplate(transactions).execute(tx -> catalog.page(null, null, null, true, Set.of(), term, "DEFAULT", PageRequest.of(0, 1000)));
                assertNotNull(actual);
                assertEquals(expected, actual.getContent().stream().map(d -> d.getId()).toList(), term);
                assertEquals(expected.size(), actual.getTotalElements(), term);
            }
            db.update("update destinations set description='uniquemodifiedzz882' where name=?", prefix);
            var updated = new TransactionTemplate(transactions).execute(tx -> catalog.page(null,null,null,true,Set.of(),"uniquemodifiedzz882","DEFAULT",PageRequest.of(0,5)));
            assertEquals(names.size(), updated.getTotalElements());
            assertTrue(updated.hasNext());
            var last = new TransactionTemplate(transactions).execute(tx -> catalog.page(null,null,null,true,Set.of(),"uniquemodifiedzz882","DEFAULT",PageRequest.of(2,5)));
            assertEquals(names.size(), last.getTotalElements());
            assertFalse(last.hasNext());
        } finally {
            db.update("delete from destinations where name=?", prefix);
        }
        var deleted = new TransactionTemplate(transactions).execute(tx -> catalog.page(null,null,null,true,Set.of(),"uniquemodifiedzz882","DEFAULT",PageRequest.of(0,5)));
        assertTrue(deleted.isEmpty());
    }
}
