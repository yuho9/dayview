package com.dayview.review;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class VisibilityTest {
    @Test
    void privateReviewKeepsNoSlugAndRepublicationCannotRestoreOldLink() {
        var review = new Review(null, null, "test", null, 4, java.time.LocalDate.of(2026, 1, 1), null);
        assertEquals("PRIVATE", review.getVisibility());
        assertNull(review.getShareSlug());

        review.changeVisibility("PUBLIC");
        var slug = review.getShareSlug();
        assertEquals(4, java.util.UUID.fromString(slug).version());
        review.changeVisibility("PUBLIC");
        assertEquals(slug, review.getShareSlug());

        review.changeVisibility("PRIVATE");
        assertNull(review.getShareSlug());
        review.changeVisibility("PUBLIC");
        assertNotNull(review.getShareSlug());
        assertNotEquals(slug, review.getShareSlug());
    }
}
