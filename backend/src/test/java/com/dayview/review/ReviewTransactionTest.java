package com.dayview.review;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import java.util.List;
import org.hibernate.SessionFactory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE,
        properties = "spring.jpa.properties.hibernate.generate_statistics=true")
@EnabledIfEnvironmentVariable(named = "DAYVIEW_ISOLATED_TEST", matches = "true")
@EnabledIfEnvironmentVariable(named = "DB_URL", matches = "jdbc:mysql://127[.]0[.]0[.]1:[1-9][0-9]{4}/dayview")
@com.dayview.WithTestJwt
class ReviewTransactionTest {
    @Autowired ReviewService service;
    @Autowired EntityManager em;
    @Autowired EntityManagerFactory factory;
    @Autowired JdbcTemplate jdbc;
    @MockitoSpyBean ReviewEmotionRepository links;

    @BeforeEach
    void isolatedFixtureOnly() {
        assertEquals(System.getenv("DB_URL").split(":")[3].split("/")[0],
                jdbc.queryForObject("SELECT @@port", String.class));
        assertEquals("dayview", jdbc.queryForObject("SELECT DATABASE()", String.class));
    }

    private CreateReviewRequest request() {
        var body = new CreateReviewRequest();
        body.title = "rollback-check";
        body.rating = 3;
        body.categoryId = 1L;
        body.emotionIds = List.of(1L, 2L);
        body.experiencedDate = "2026-12-14";
        return body;
    }

    @Test
    @Transactional
    void usesServerOwnerAndGeneratedKey() {
        var result = service.create(request());
        em.flush();
        assertTrue(result.id() > 8);
        assertEquals(1L, jdbc.queryForObject("SELECT user_id FROM reviews WHERE id = ?", Long.class, result.id()));
        assertEquals(2, result.emotions().size());
        assertEquals("PRIVATE", result.visibility());
    }

    @Test
    void duplicateLinkRollsBackParentAndAllLinks() {
        var before = counts();
        doAnswer(call -> {
            call.callRealMethod();
            em.flush();
            Review review = call.getArgument(0);
            assertEquals(2, jdbc.queryForObject("SELECT COUNT(*) FROM review_emotions WHERE review_id=?",
                    Integer.class, review.getId()));
            jdbc.update("INSERT INTO review_emotions (review_id, emotion_id) VALUES (?, ?)", review.getId(), 1);
            return null;
        }).when(links).insert(any(), anyList());
        assertThrows(DuplicateKeyException.class, () -> service.create(request()));
        assertEquals(before, counts());
    }

    @Test
    void boundedQueriesAndStablePages() {
        var all = new ReviewFilter(null, null, null, null, null, null, null);
        var stats = factory.unwrap(SessionFactory.class).getStatistics();
        for (int size : List.of(1, 6, 100)) {
            stats.clear();
            var page = service.search(all, 0, size);
            assertEquals(Math.min(size, 7), page.items().size());
            assertEquals(3, stats.getPrepareStatementCount());
        }
        var first = service.search(all, 0, 6);
        assertEquals(List.of(6L, 2L, 1L, 4L, 3L, 5L), first.items().stream().map(ReviewResponse::id).toList());
        assertEquals(7, service.search(all, 1, 6).items().getFirst().id());
        stats.clear();
        assertEquals(4, service.search(new ReviewFilter(null, 2L, null, null, null, null, null), 0, 6).items().size());
        assertEquals(3, stats.getPrepareStatementCount());
        stats.clear();
        assertEquals(2, service.detail(1).emotions().size());
        assertEquals(2, stats.getPrepareStatementCount());
        assertEquals(404, assertThrows(ResponseStatusException.class, () -> service.detail(8)).getStatusCode().value());
    }

    @Test
    void updateRollsBackBothReviewAndTagReplacement() {
        var original = service.detail(1);
        var update = new UpdateReviewRequest(null, null, "PUBLIC");
        update.title = "changed";
        update.categoryId = 2L;
        update.rating = 1;
        update.experiencedDate = "2026-12-09";
        update.emotionIds = List.of(3L);
        doAnswer(call -> {
            call.callRealMethod();
            em.flush();
            assertNotNull(jdbc.queryForObject("SELECT share_slug FROM reviews WHERE id=1", String.class));
            assertEquals("changed", jdbc.queryForObject("SELECT title FROM reviews WHERE id=1", String.class));
            assertEquals(List.of(3L), jdbc.queryForList(
                    "SELECT emotion_id FROM review_emotions WHERE review_id=1", Long.class));
            jdbc.update("INSERT INTO review_emotions (review_id, emotion_id) VALUES (1, 3)");
            return null;
        }).when(links).replace(any(), anyList());
        assertThrows(DuplicateKeyException.class, () -> service.update(1, update));
        assertEquals(original, service.detail(1));
    }

    @Autowired ReviewRepository reviews;

    @Test
    @Transactional
    void aggregateBeyondOnePageAndAcrossMonths() {
        assertEquals(new ReviewService.Summary(0, null), ReviewService.Summary.from(reviews.totals(999L)));
        assertEquals(new ReviewService.Summary(1, 5.0), ReviewService.Summary.from(reviews.totals(2L)));
        assertEquals(7, service.summary().totalCount());
        for (int i = 0; i < 101; i++) {
            jdbc.update("""
                    insert into reviews (user_id,category_id,title,rating,experienced_date,created_at,updated_at)
                    values (1,1,'aggregate',4,?,now(),now())
                    """, i == 100 ? "2028-03-01" : "2028-02-29");
        }
        assertEquals(108, service.summary().totalCount());
        assertEquals(428.0 / 108, service.summary().averageRating(), 0.000001);
        assertEquals(List.of(new ReviewRepository.DayCount(java.time.LocalDate.of(2028, 2, 29), 100)),
                service.calendar("2028-02"));
        assertEquals(1, service.calendar("2028-03").getFirst().count());
    }

    @Test
    void matchingMultipleEmotionsCountsEachReviewOnce() {
        var filter = new ReviewFilter(null, null, null, List.of(1L, 2L), null, null, null);
        var page = service.search(filter, 0, 2);
        assertEquals(3, page.totalElements());
        assertEquals(List.of(6L, 1L), page.items().stream().map(ReviewResponse::id).toList());
        assertEquals(3, service.search(filter, 1, 2).items().getFirst().id());
    }

    @Test
    void sharingLifecycle() {
        var input = request();
        input.visibility = "PUBLIC";
        var created = service.create(input);
        var slug = created.shareSlug();
        assertEquals(2, service.shared(slug).emotions().size());
        var edit = new UpdateReviewRequest(null, null, "PUBLIC");
        edit.title = "updated";
        edit.categoryId = 2L;
        edit.rating = 4;
        edit.experiencedDate = "2026-12-09";
        edit.emotionIds = List.of();
        long id = created.id();
        assertEquals(slug, service.update(id, edit).shareSlug());
        assertTrue(service.shared(slug).emotions().isEmpty());
        edit.visibility = "PRIVATE";
        assertNull(service.update(id, edit).shareSlug());
        assertEquals(404, assertThrows(ResponseStatusException.class, () -> service.shared(slug)).getStatusCode().value());
        edit.visibility = "PUBLIC";
        edit.emotionIds = List.of(3L);
        var next = service.update(id, edit).shareSlug();
        assertNotEquals(slug, next);
        service.delete(id);
        assertThrows(ResponseStatusException.class, () -> service.shared(next));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM review_emotions WHERE review_id=?", Integer.class, id));
    }

    private List<Long> counts() {
        return List.of(jdbc.queryForObject("SELECT COUNT(*) FROM reviews", Long.class),
                jdbc.queryForObject("SELECT COUNT(*) FROM review_emotions", Long.class));
    }
}
