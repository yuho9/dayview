package com.dayview.review;

import jakarta.validation.constraints.*;
import java.util.List;
import org.hibernate.validator.constraints.CodePointLength;

public class CreateReviewRequest {
    @NotBlank @CodePointLength(max = 50)
    public String title;

    @CodePointLength(max = 1000)
    public String content;

    @NotNull @Min(1) @Max(5)
    public Integer rating;

    @NotNull @Positive
    public Long categoryId;

    @NotNull
    public List<@NotNull @Positive Long> emotionIds;

    @NotBlank
    public String experiencedDate;

    public String experiencedTime;

    // Omission defaults to PRIVATE. An explicit null is invalid.
    @NotNull @Pattern(regexp = "PRIVATE|PUBLIC")
    public String visibility = "PRIVATE";
}
