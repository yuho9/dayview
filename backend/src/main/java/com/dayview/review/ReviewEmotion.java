package com.dayview.review;

import com.dayview.emotion.EmotionTag;
import jakarta.persistence.*;

@Entity
@Table(name = "review_emotions")
public class ReviewEmotion {
    @EmbeddedId
    private ReviewEmotionId id;

    @MapsId("reviewId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "review_id", nullable = false)
    private Review review;

    @MapsId("emotionId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "emotion_id", nullable = false)
    private EmotionTag emotion;

    protected ReviewEmotion() {}

    ReviewEmotion(Review review, EmotionTag emotion) {
        this.review = review;
        this.emotion = emotion;
        this.id = new ReviewEmotionId(review.getId(), emotion.getId());
    }
}
