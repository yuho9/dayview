package com.dayview.review;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

// PUT must explicitly supply nullable fields and has no visibility default.
public final class UpdateReviewRequest extends CreateReviewRequest {
    @JsonCreator
    public UpdateReviewRequest(@JsonProperty(value = "content", required = true) String content,
                               @JsonProperty(value = "experiencedTime", required = true) String experiencedTime,
                               @JsonProperty(value = "visibility", required = true) String visibility) {
        this.content = content;
        this.experiencedTime = experiencedTime;
        this.visibility = visibility;
    }
}
