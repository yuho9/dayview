package com.dayview.review;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.Objects;

@Embeddable
public class ReviewEmotionId implements Serializable {
    @Column(name = "review_id", nullable = false)
    private Long reviewId;

    @Column(name = "emotion_id", nullable = false)
    private Long emotionId;

    protected ReviewEmotionId() {}

    ReviewEmotionId(Long reviewId, Long emotionId) {
        this.reviewId = reviewId;
        this.emotionId = emotionId;
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof ReviewEmotionId key
                && Objects.equals(reviewId, key.reviewId) && Objects.equals(emotionId, key.emotionId);
    }

    @Override
    public int hashCode() { return Objects.hash(reviewId, emotionId); }
}
