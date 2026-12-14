package com.dayview.review;

import java.time.LocalDate;
import java.util.List;

public record PublicReviewResponse(String title, String content, int rating, String category,
                                   List<String> emotions, LocalDate experiencedDate,
                                   @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_EMPTY) List<String> images) {}
