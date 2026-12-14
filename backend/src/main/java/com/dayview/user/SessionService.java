package com.dayview.user;

import com.dayview.security.AccessTokens;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.*;
import java.util.Base64;
import java.util.HexFormat;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Profile({"dev", "prod"})
@Service
public class SessionService {
    static final Duration LIFETIME = Duration.ofDays(7);
    private final SecureRandom random = new SecureRandom();
    private final AuthService auth;
    private final AccessTokens access;
    private final RefreshSessionRepository sessions;

    public SessionService(AuthService auth, AccessTokens access, RefreshSessionRepository sessions) {
        this.auth = auth;
        this.access = access;
        this.sessions = sessions;
    }

    record Pair(String accessToken, String refreshToken) {
        @Override public String toString() { return "Pair[redacted]"; }
    }

    private String hash(String raw) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(raw.getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private Pair issue(long userId) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        sessions.save(new RefreshSession(userId, hash(raw), LocalDateTime.now(ZoneOffset.UTC)));
        return new Pair(access.issue(userId), raw);
    }

    @Transactional
    public Pair login(String email, String password) {
        return issue(auth.authenticate(email, password));
    }

    @Transactional
    public Pair rotate(String raw) {
        if (raw == null || !raw.matches("[A-Za-z0-9_-]{43}")) throw AuthService.unauthorized();
        var session = sessions.findByTokenHash(hash(raw)).orElseThrow(AuthService::unauthorized);
        return issue(session.consume(LocalDateTime.now(ZoneOffset.UTC)));
    }

    @Transactional
    public void logout(String raw) {
        if (raw != null && raw.matches("[A-Za-z0-9_-]{43}"))
            sessions.findByTokenHash(hash(raw)).ifPresent(s -> s.revoke(LocalDateTime.now(ZoneOffset.UTC)));
    }
}
