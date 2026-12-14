package com.dayview.review;

import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public record ReviewFilter(String keyword, Long categoryId, Integer rating, List<Long> emotionIds,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to, String visibility) {

    public ReviewFilter {
        if (keyword != null) keyword = keyword.strip();
        if (emotionIds == null) emotionIds = List.of();
    }

    void validate() {
        if ((categoryId != null && categoryId < 1)
                || (rating != null && (rating < 1 || rating > 5))
                || emotionIds.stream().anyMatch(id -> id == null || id < 1)
                || (keyword != null && keyword.codePointCount(0, keyword.length()) > 1000)
                || (from != null && to != null && from.isAfter(to))
                || (visibility != null && !List.of("PRIVATE", "PUBLIC").contains(visibility))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
    }
}
