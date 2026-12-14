package com.dayview;

import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.util.List;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.test.context.support.WithSecurityContext;
import org.springframework.security.test.context.support.WithSecurityContextFactory;

// Existing SQL fixtures belong to member 1. Only test code installs this principal.
@Retention(RetentionPolicy.RUNTIME)
@WithSecurityContext(factory = WithTestJwt.Factory.class)
public @interface WithTestJwt {
    class Factory implements WithSecurityContextFactory<WithTestJwt> {
        @Override
        public SecurityContext createSecurityContext(WithTestJwt annotation) {
            var context = SecurityContextHolder.createEmptyContext();
            var jwt = Jwt.withTokenValue("test-principal").header("alg", "HS256").subject("1").build();
            context.setAuthentication(new JwtAuthenticationToken(jwt, List.of()));
            return context;
        }
    }
}
