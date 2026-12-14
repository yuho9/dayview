package com.dayview.user;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "refresh_sessions")
@org.hibernate.annotations.DynamicUpdate
class RefreshSession {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private long userId;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "token_hash", length = 64, nullable = false, unique = true, updatable = false)
    private String tokenHash;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "expires_at", nullable = false, updatable = false)
    private LocalDateTime expiresAt;

    @Column(name = "revoked_at")
    private LocalDateTime revokedAt;

    protected RefreshSession() {}

    RefreshSession(long userId, String hash, LocalDateTime now) {
        this.userId = userId;
        tokenHash = hash;
        createdAt = now;
        expiresAt = now.plus(SessionService.LIFETIME);
    }

    long consume(LocalDateTime now) {
        if (revokedAt != null || !expiresAt.isAfter(now)) throw AuthService.unauthorized();
        revokedAt = now;
        return userId;
    }

    void revoke(LocalDateTime now) {
        if (revokedAt == null) revokedAt = now;
    }
}
