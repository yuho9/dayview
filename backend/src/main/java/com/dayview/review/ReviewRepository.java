package com.dayview.review;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    String OWNER = " from Review r where fk(r.user) = :owner";
    // The count and content queries must select the same reviews, even for multiple matching tags.
    String FILTERED = OWNER + """
             and (:#{#f.categoryId} is null or fk(r.category) = :#{#f.categoryId})
             and (:#{#f.rating} is null or r.rating = :#{#f.rating})
             and (:#{#f.visibility} is null or r.visibility = :#{#f.visibility})
             and (:#{#f.from} is null or r.experiencedDate >= :#{#f.from})
             and (:#{#f.to} is null or r.experiencedDate <= :#{#f.to})
             and (:#{#f.keyword} is null or locate(:#{#f.keyword}, r.title) > 0
                  or locate(:#{#f.keyword}, r.content) > 0)
             and (:#{#f.emotionIds.isEmpty()} = true or exists (
                  select 1 from ReviewEmotion e where e.review = r and e.id.emotionId in :#{#f.emotionIds}))
            """;

    @Query("select count(r)" + FILTERED)
    long countMatches(@Param("owner") long owner, @Param("f") ReviewFilter filter);

    @EntityGraph(attributePaths = "category")
    @Query("select r" + FILTERED)
    List<Review> matches(@Param("owner") long owner, @Param("f") ReviewFilter filter, Pageable page);

    record PublicRow(String title, String content, byte rating, String category, String emotion,
                     java.time.LocalDate day) {}

    @Query("""
            select r.title, r.content, r.rating, r.category.name, tag.name, r.experiencedDate
            from Review r left join ReviewEmotion link on link.review = r left join link.emotion tag
            where r.visibility = 'PUBLIC' and r.shareSlug = :slug order by tag.id
            """)
    List<PublicRow> shared(@Param("slug") String slug);

    record CategoryCount(long id, String name, long count) {}

    @Query("""
        select r.category.id, r.category.name, count(r) from Review r
        where fk(r.user) = :owner and r.experiencedDate between :start and :end
        group by r.category.id,r.category.name order by count(r) desc,r.category.id
        """)
    List<CategoryCount> counts(@Param("owner") long owner, @Param("start") java.time.LocalDate start,
                               @Param("end") java.time.LocalDate end);

    record Totals(long count, Long ratingSum) {}
    record DayCount(java.time.LocalDate date, long count) {}

    @Query("select count(r), sum(r.rating)" + OWNER)
    Totals totals(@Param("owner") long owner);

    @Query("select r.experiencedDate, count(r)" + OWNER
            + " and r.experiencedDate between :start and :end group by r.experiencedDate order by r.experiencedDate")
    List<DayCount> calendar(@Param("owner") long owner, @Param("start") java.time.LocalDate start,
                           @Param("end") java.time.LocalDate end);

    @EntityGraph(attributePaths = "category")
    @Query("select r" + OWNER + " and r.id = :id")
    Optional<Review> findByIdAndUserId(@Param("id") long id, @Param("owner") long owner);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("select r" + OWNER + " and r.id = :id")
    Optional<Review> lockOwned(@Param("id") long id, @Param("owner") long owner);
}
