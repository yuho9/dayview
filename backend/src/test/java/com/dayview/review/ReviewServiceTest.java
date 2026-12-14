package com.dayview.review;

import com.dayview.category.CategoryRepository;
import com.dayview.common.JsonConfig;
import com.dayview.emotion.EmotionRepository;
import com.dayview.user.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Pageable;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(ReviewController.class)
@Import({ReviewService.class, JsonConfig.class})
@ActiveProfiles("dev")
@com.dayview.WithTestJwt
class ReviewServiceTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @MockitoBean ReviewImages images;
    @MockitoBean ReviewRepository reviews;
    @MockitoBean ReviewEmotionRepository links;
    @MockitoBean UserRepository users;
    @MockitoBean CategoryRepository categories;
    @MockitoBean EmotionRepository emotions;

    private static Map<String, Object> valid() {
        return new HashMap<>(Map.of("title", "하루", "rating", 5, "categoryId", 2,
                "emotionIds", List.of(), "experiencedDate", "2026-12-14"));
    }

    static Stream<Arguments> invalid() {
        return Stream.of(Arguments.of("title", 1), Arguments.of("content", true),
                Arguments.of("emotionIds", List.of(-1)), Arguments.of("visibility", null),
                Arguments.of("userId", 2), Arguments.of("visibility", "public"),
                Arguments.of("shareSlug", "invalid"), Arguments.of("title", " "),
                Arguments.of("title", "a".repeat(51)), Arguments.of("content", "a".repeat(1001)),
                Arguments.of("rating", 0), Arguments.of("rating", 6), Arguments.of("rating", 3.5),
                Arguments.of("rating", "5"), Arguments.of("categoryId", -1),
                Arguments.of("emotionIds", List.of(1, 1)), Arguments.of("emotionIds", List.of("1")),
                Arguments.of("experiencedDate", "2026-02-29"), Arguments.of("experiencedTime", "24:00"),
                Arguments.of("experiencedTime", "10:30:10"));
    }

    @ParameterizedTest
    @MethodSource("invalid")
    void invalidInputIsRejectedBeforeDatabaseAccess(String field, Object value) throws Exception {
        var body = valid();
        body.put(field, value);
        mvc.perform(post("/api/v1/reviews").with(csrf()).contentType("application/json")
                .content(mapper.writeValueAsBytes(body))).andExpect(status().isBadRequest());
        verifyNoInteractions(reviews, links, users, categories, emotions);
    }

    @Test
    void pageIsZeroBasedAndBounded() throws Exception {
        when(reviews.countMatches(eq(1L), any())).thenReturn(7L);
        mvc.perform(get("/api/v1/reviews?categoryId=2&page=1&size=6"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalPages").value(2));
        verify(reviews).matches(eq(1L), argThat(f -> f.categoryId() == 2L), argThat((Pageable p) -> p.getOffset() == 6));
        for (String query : List.of("page=-1", "size=101", "categoryId=0", "rating=6", "emotionIds=-1",
                "visibility=ALL", "from=2026-02-30", "from=2026-02-01&to=2026-01-31")) {
            mvc.perform(get("/api/v1/reviews?" + query)).andExpect(status().isBadRequest());
        }
    }

    @Test
    void unrelatedDatabaseFailureHasSafeErrorBody() throws Exception {
        when(reviews.countMatches(eq(1L), any())).thenThrow(
                new org.springframework.dao.DataIntegrityViolationException("private database diagnostics"));
        mvc.perform(get("/api/v1/reviews"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.error.code").value("INTERNAL_SERVER_ERROR"))
                .andExpect(content().string(org.hamcrest.Matchers.not(
                        org.hamcrest.Matchers.containsString("private database diagnostics"))));
    }

    @Test
    void putRequiresEveryFieldEvenWhenNullable() throws Exception {
        var input = valid();
        input.put("content", null);
        input.put("experiencedTime", null);
        input.put("visibility", "PRIVATE");
        for (String field : input.keySet()) {
            var incomplete = new HashMap<>(input);
            incomplete.remove(field);
            mvc.perform(put("/api/v1/reviews/1").with(csrf()).contentType("application/json")
                    .content(mapper.writeValueAsBytes(incomplete)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error.code").value("INVALID_INPUT"))
                    .andExpect(jsonPath("$.error.fields." + field).exists());
        }
        verifyNoInteractions(reviews, links, users, categories, emotions);
    }

    @Test
    void unknownCategoryAndEmotionAreRejected() throws Exception {
        var body = valid();
        mvc.perform(post("/api/v1/reviews").with(csrf()).contentType("application/json")
                .content(mapper.writeValueAsBytes(body))).andExpect(status().isBadRequest());
        when(categories.findById(2L)).thenReturn(Optional.of(mock(com.dayview.category.Category.class)));
        body.put("emotionIds", List.of(999));
        mvc.perform(post("/api/v1/reviews").with(csrf()).contentType("application/json")
                .content(mapper.writeValueAsBytes(body))).andExpect(status().isBadRequest());
        verify(emotions).findAllById(List.of(999L));
        verifyNoInteractions(reviews, links);
    }
}
