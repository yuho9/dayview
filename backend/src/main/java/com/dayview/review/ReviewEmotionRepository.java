package com.dayview.review;

import com.dayview.emotion.EmotionTag;
import jakarta.persistence.EntityManager;
import java.util.List;
import org.springframework.stereotype.Repository;

@Repository
public class ReviewEmotionRepository {
    private final EntityManager em;

    public ReviewEmotionRepository(EntityManager em) {
        this.em = em;
    }

    public record TagRow(Long reviewId, Long emotionId, String name) {}

    public List<TagRow> findTags(long owner, List<Long> ids) {
        return em.createQuery("""
                select link.review.id, tag.id, tag.name
                from ReviewEmotion link join link.emotion tag
                where fk(link.review.user) = :owner and link.review.id in :ids
                order by link.review.id, tag.id
                """, TagRow.class)
                .setParameter("owner", owner)
                .setParameter("ids", ids)
                .getResultList();
    }

    public void replace(Review review, List<EmotionTag> tags) {
        em.createQuery("delete from ReviewEmotion link where link.review = :review")
                .setParameter("review", review).executeUpdate();
        insert(review, tags);
    }

    public void insert(Review review, List<EmotionTag> tags) {
        // New composite keys are already populated. Avoid a merge lookup per link.
        for (var tag : tags) em.persist(new ReviewEmotion(review, tag));
    }
}
