package com.smarttravel.backend;

import com.smarttravel.backend.features.category.service.CatalogPolicy;
import com.smarttravel.backend.features.destination.domain.Destination;
import com.smarttravel.backend.features.destination.repository.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.*;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import java.util.*;
import static org.assertj.core.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@ContextConfiguration(initializers = TestDatabaseGuard.class)
class DiscoverySearchIndexTest {
    @Autowired JdbcTemplate db;
    @Autowired DestinationDiscoveryRead discovery;
    @Autowired DestinationRepository destinations;
    @Autowired DiscoverySubstringCandidates candidates;
    @Autowired PlatformTransactionManager manager;
    private final String marker = "disc-index-" + UUID.randomUUID();
    private TransactionTemplate read;

    @BeforeEach void seed() {
        read = new TransactionTemplate(manager); read.setReadOnly(true);
        long beach = db.queryForObject("select id from categories where code='BEACH'", Long.class);
        long food = db.queryForObject("select id from categories where code='FOOD'", Long.class);
        var rows = new ArrayList<Object[]>();
        for (int index=0;index<1600;index++) rows.add(new Object[]{marker + " Biển An Bình " + index,
                marker + " Common beach " + index, index % 2 == 0 ? beach : food,
                index % 3 == 0 ? null : 10000, index % 5 == 0 ? null : 50000, index % 17 == 0 ? "INACTIVE" : "ACTIVE"});
        for (String name : List.of("Tháp Hải Đăng zxqrare", "English only", "100%_literal", "xStraße", "Cafe\u0301", "東京 café", "The and place"))
            rows.add(new Object[]{marker + " " + name, "Orbitalquasar " + name, beach, 0, 0, "ACTIVE"});
        db.batchUpdate("insert into destinations(name,name_en,category_id,price_min_vnd,price_max_vnd,status,latitude,longitude) values(?,?,?,?,?,?,16.05,108.2)", rows);
    }

    @AfterEach void cleanup() {
        db.update("delete from destinations where name like ?", marker + "%");
    }

    private void same(String search, Set<String> codes, Long min, Long max, int page, int size) {
        read.execute(status -> {
            var paging = PageRequest.of(page, size);
            var expected = destinations.discover(search, codes, min, max, paging);
            var actual = discovery.find(search, codes, min, max, paging);
            assertThat(actual.getContent()).extracting(Destination::getId)
                    .as("query=%s page=%s", search, page)
                    .containsExactlyElementsOf(expected.getContent().stream().map(Destination::getId).toList());
            assertThat(actual.hasNext()).isEqualTo(expected.hasNext());
            return null;
        });
    }

    @Test void rareVietnameseAndEnglishNamesMatchOriginalSubstringSemantics() {
        for (String search : List.of("hải đăng zxq", "orbitalquasar", "the and", "100%_", "xstrasse", "cafe", "東京", "zznomatchq")) {
            same(search, CatalogPolicy.CODES, null, null, 0, 2);
            same(search, CatalogPolicy.CODES, null, null, 1, 2);
        }
        read.execute(status -> {
            assertThat(candidates.find("orbitalquasar")).isPresent();
            assertThat(candidates.find("zznomatchq")).isPresent();
            assertThat(candidates.find("a")).isEmpty();
            return null;
        });
    }

    @Test void commonNamesCategoryPriceAndDeepPagesKeepIdOrderAndHasNext() {
        for (int page : List.of(0, 1, 20, 50, 70)) {
            same("common beach", CatalogPolicy.CODES, null, null, page, 24);
            same("biển", Set.of("BEACH"), 20000L, 30000L, page, 24);
        }
        same("a", CatalogPolicy.CODES, null, null, 0, 24);
        same("", CatalogPolicy.CODES, null, null, 1, 24);
    }

    @Test void indexTracksEnglishNameUpdatesAndNeverSearchesDescription() {
        db.update("update destinations set name_en='uniquetelescope' where name=?", marker + " English only");
        same("uniquetelescope", CatalogPolicy.CODES, null, null, 0, 24);
        db.update("update destinations set name_en=null, description='uniquetelescope' where name=?", marker + " English only");
        same("uniquetelescope", CatalogPolicy.CODES, null, null, 0, 24);
        read.execute(status -> {
            assertThat(discovery.find("uniquetelescope", CatalogPolicy.CODES, null, null, PageRequest.of(0,24))).isEmpty();
            return null;
        });
    }

    @Test void manyExceptionalUnicodeNamesFallBackWithoutLosingResults() {
        long beach = db.queryForObject("select id from categories where code='BEACH'", Long.class);
        var rows = new ArrayList<Object[]>();
        for (int index=0;index<300;index++) rows.add(new Object[]{marker + " 東京 " + index, "unicodeprobe " + index, beach});
        db.batchUpdate("insert into destinations(name,name_en,category_id,latitude,longitude) values(?,?,?,16.05,108.2)", rows);
        read.execute(status -> {
            assertThat(candidates.find("unicodeprobe")).isEmpty();
            return null;
        });
        same("unicodeprobe", CatalogPolicy.CODES, null, null, 0, 24);
        same("unicodeprobe", CatalogPolicy.CODES, null, null, 12, 24);
    }
}
