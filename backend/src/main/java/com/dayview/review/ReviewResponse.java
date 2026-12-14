package com.dayview.review;

import com.dayview.common.NamedResponse;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;

public record ReviewResponse(
        long id, String title, String content, int rating, NamedResponse category,
        List<NamedResponse> emotions, LocalDate experiencedDate, String experiencedTime,
        String visibility, String shareSlug, String createdAt, String updatedAt,
        @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_EMPTY) List<String> images) {

    private static final DateTimeFormatter CLOCK = DateTimeFormatter.ofPattern("HH:mm");

    static ReviewResponse from(Review review, List<NamedResponse> emotions, List<String> images) {
        var category = review.getCategory();
        var time = review.getExperiencedTime();
        return new ReviewResponse(review.getId(), review.getTitle(), review.getContent(), review.getRating(),
                new NamedResponse(category.getId(), category.getName()), List.copyOf(emotions),
                review.getExperiencedDate(), time == null ? null : time.format(CLOCK),
                review.getVisibility(), review.getShareSlug(),
                review.getCreatedAt().toInstant(ZoneOffset.UTC).toString(),
                review.getUpdatedAt().toInstant(ZoneOffset.UTC).toString(), images);
    }
}
