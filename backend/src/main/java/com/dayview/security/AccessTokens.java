package com.dayview.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.time.*;
import java.util.*;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.core.env.Environment;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Component;
import org.springframework.context.annotation.Profile;

@Component
@Profile({"dev", "prod"})
public class AccessTokens {
    public static final Duration TTL = Duration.ofMinutes(15);
    private static final String ISSUER = "https://dayview.local/auth";
    private static final String AUDIENCE = "dayview-api";
    private final NimbusJwtEncoder encoder;
    private final NimbusJwtDecoder decoder;

    public AccessTokens(Environment env) {
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(env.getRequiredProperty("JWT_SECRET"));
        } catch (IllegalArgumentException ex) {
            throw new IllegalStateException("JWT_SECRET must be Base64");
        }
        if (bytes.length < 32 || Base64.getEncoder().encodeToString(bytes).chars().distinct().count() < 12)
            throw new IllegalStateException("JWT_SECRET requires at least 32 random bytes");
        var key = new SecretKeySpec(bytes, "HmacSHA256");
        encoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                new JwtTimestampValidator(Duration.ZERO), new JwtIssuerValidator(ISSUER), this::claims));
    }

    private OAuth2TokenValidatorResult claims(Jwt jwt) {
        var subject = jwt.getSubject();
        var issued = jwt.getIssuedAt();
        var expiry = jwt.getExpiresAt();
        var now = Instant.now();
        if (subject != null && subject.matches("[1-9][0-9]{0,18}") && validId(subject)
                && jwt.getAudience() != null && jwt.getAudience().contains(AUDIENCE)
                && issued != null && !issued.isAfter(now) && expiry != null && expiry.isAfter(now)
                && !expiry.isAfter(issued.plus(TTL))) {
            return OAuth2TokenValidatorResult.success();
        }
        return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"));
    }

    private boolean validId(String value) {
        try { return Long.parseLong(value) > 0; }
        catch (NumberFormatException ignored) { return false; }
    }

    public Jwt decode(String token) {
        return decoder.decode(token);
    }

    public String issue(long userId) {
        var now = Instant.now();
        var claims = JwtClaimsSet.builder().issuer(ISSUER).audience(List.of(AUDIENCE))
                .subject(Long.toString(userId)).id(UUID.randomUUID().toString())
                .issuedAt(now).expiresAt(now.plus(TTL)).build();
        return encoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
    }
}
