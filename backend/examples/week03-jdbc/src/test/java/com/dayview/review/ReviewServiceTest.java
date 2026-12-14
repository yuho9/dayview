package com.dayview.review;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ReviewServiceTest {
    private final ReviewRepository repository = mock(ReviewRepository.class);
    private final ReviewService service = new ReviewService(repository);

    private static Map<String, Object> valid() {
        return new HashMap<>(Map.of("title", "하루", "rating", 5, "categoryId", 2,
                "emotionIds", List.of(), "experiencedDate", "2026-12-14"));
    }

    static Stream<Arguments> invalid() {
        return Stream.of(Arguments.of("userId", 2), Arguments.of("visibility", "PUBLIC"),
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
    void invalidInputIsRejectedBeforeDatabaseAccess(String field, Object value) {
        var body = valid();
        body.put(field, value);
        assertEquals(400, assertThrows(ResponseStatusException.class, () -> service.create(body))
                .getStatusCode().value());
        verifyNoInteractions(repository);
    }

    @Test
    void usesServerOwnerAndGeneratedKey() {
        when(repository.categoryExists(2)).thenReturn(true);
        when(repository.allEmotionsExist(Set.of())).thenReturn(true);
        when(repository.insert(eq(1L), eq(2L), eq("하루"), isNull(), eq(5), any(), isNull())).thenReturn(42L);
        when(repository.find(1, 42)).thenReturn(Optional.of(Map.of("id", 42L)));
        assertEquals(42L, service.create(valid()).get("id"));
        verify(repository).linkEmotions(42L, Set.of());
    }

    @Test
    void pageIsZeroBasedAndBounded() {
        when(repository.count(1, 2L)).thenReturn(7L);
        assertEquals(2L, service.list(2L, 1, 6).get("totalPages"));
        verify(repository).list(1, 2L, 6, 6L);
        assertThrows(ResponseStatusException.class, () -> service.list(null, -1, 6));
        assertThrows(ResponseStatusException.class, () -> service.list(null, 0, 101));
    }
}
