package com.dayview.security;

import com.dayview.common.ApiException;
import java.util.Map;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

public final class CurrentUser {
    private CurrentUser() {}

    public static long id() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken && auth.isAuthenticated())
            return Long.parseLong(auth.getName());
        throw new ApiException(ApiException.Code.UNAUTHORIZED, Map.of());
    }
}
