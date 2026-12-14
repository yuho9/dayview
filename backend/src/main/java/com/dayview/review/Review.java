package com.dayview.review;

import com.dayview.category.Category;
import com.dayview.user.User;
import jakarta.persistence.*;
import java.time.*;
import java.time.temporal.ChronoUnit;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "reviews")
public class Review {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @Column(nullable = false, length = 50)
    private String title;

    @Column(length = 1000)
    private String content;

    @Column(nullable = false)
    private byte rating;

    @Column(name = "experienced_date", nullable = false)
    private LocalDate experiencedDate;

    @Column(name = "experienced_time")
    private LocalTime experiencedTime;

    @Column(nullable = false, length = 10)
    private String visibility;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "share_slug", unique = true, length = 36)
    private String shareSlug;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    protected Review() {}

    Review(User user, Category category, String title, String content, int rating,
           LocalDate experiencedDate, LocalTime experiencedTime) {
        this.user = user;
        revise(category, title, content, rating, experiencedDate, experiencedTime);
        this.visibility = "PRIVATE";
        this.createdAt = updatedAt;
    }

    void changeVisibility(String next) {
        if (visibility.equals(next)) return;
        visibility = next;
        shareSlug = "PUBLIC".equals(next) ? java.util.UUID.randomUUID().toString() : null;
    }

    void revise(Category category, String title, String content, int rating,
                LocalDate experiencedDate, LocalTime experiencedTime) {
        this.category = category;
        this.title = title;
        this.content = content;
        this.rating = (byte) rating;
        this.experiencedDate = experiencedDate;
        this.experiencedTime = experiencedTime;
        this.updatedAt = LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
    }

    public Long getId() { return id; }
    public Category getCategory() { return category; }
    public String getTitle() { return title; }
    public String getContent() { return content; }
    public int getRating() { return rating; }
    public LocalDate getExperiencedDate() { return experiencedDate; }
    public LocalTime getExperiencedTime() { return experiencedTime; }
    public String getVisibility() { return visibility; }
    public String getShareSlug() { return shareSlug; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
