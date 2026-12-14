package com.dayview.security;

import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.oauth2.jwt.JwtException;

import static org.junit.jupiter.api.Assertions.*;

class AccessTokensTest {
    private AccessTokens tokens() {
        byte[] key = new byte[32];
        new SecureRandom().nextBytes(key);
        return new AccessTokens(new MockEnvironment().withProperty("JWT_SECRET",
                Base64.getEncoder().encodeToString(key)));
    }

    @Test
    void validatesKeySubjectAndLifetime() {
        var tokens = tokens();
        var encoded = tokens.issue(42);
        var jwt = tokens.decode(encoded);
        assertEquals("42", jwt.getSubject());
        assertEquals(Duration.ofMinutes(15), Duration.between(jwt.getIssuedAt(), jwt.getExpiresAt()));
        assertThrows(JwtException.class, () -> tokens().decode(encoded));
        assertThrows(JwtException.class, () -> tokens.decode(tokens.issue(0)));
    }

    @Test
    void missingOrShortSecretsCannotStart() {
        assertThrows(IllegalStateException.class, () -> new AccessTokens(new MockEnvironment()));
        byte[] key = new byte[16];
        new SecureRandom().nextBytes(key);
        var env = new MockEnvironment().withProperty("JWT_SECRET", Base64.getEncoder().encodeToString(key));
        assertThrows(IllegalStateException.class, () -> new AccessTokens(env));
    }
}
