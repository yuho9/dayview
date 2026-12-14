package com.dayview.review;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

// Explicitly opt in only against a disposable WEEK 02 fixture, never the development server.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
@EnabledIfEnvironmentVariable(named = "DAYVIEW_ISOLATED_TEST", matches = "true")
class ReviewTransactionTest {
    @Autowired ReviewService service;
    @Autowired JdbcTemplate jdbc;
    @MockitoSpyBean ReviewRepository repository;

    @Test
    void duplicateLinkRollsBackParentAndAllLinks() {
        assertTrue(System.getenv("DB_URL").matches("jdbc:mysql://127[.]0[.]0[.]1:[1-9][0-9]{4}/dayview"));
        var before = counts();
        doAnswer(call -> {
            call.callRealMethod();
            // Repeating the actual batch forces a composite PK violation after the first write.
            return call.callRealMethod();
        }).when(repository).linkEmotions(anyLong(), anySet());
        var body = Map.<String, Object>of("title", "rollback-check", "rating", 3, "categoryId", 1,
                "emotionIds", List.of(1, 2), "experiencedDate", "2026-12-14");
        assertThrows(DuplicateKeyException.class, () -> service.create(body));
        assertEquals(before, counts());
    }

    private List<Long> counts() {
        return List.of(jdbc.queryForObject("SELECT COUNT(*) FROM reviews", Long.class),
                jdbc.queryForObject("SELECT COUNT(*) FROM review_emotions", Long.class));
    }
}
