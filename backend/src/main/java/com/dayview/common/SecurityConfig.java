package com.dayview.common;

import com.dayview.security.AccessTokens;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.util.List;
import org.springframework.context.annotation.*;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.web.cors.*;
import org.springframework.web.filter.CorsFilter;

@Configuration
@Profile({"dev", "prod"})
public class SecurityConfig {
    private final List<String> origins;
    private final boolean production;

    public SecurityConfig(Environment env) {
        production = env.matchesProfiles("prod");
        if (!production) {
            origins = List.of("http://127.0.0.1:5173", "http://localhost:5173");
            return;
        }
        var origin = URI.create(env.getRequiredProperty("DAYVIEW_ORIGIN"));
        if (!"https".equals(origin.getScheme()) || origin.getHost() == null || origin.getUserInfo() != null
                || !origin.toString().equals("https://" + origin.getRawAuthority())
                || !env.getProperty("server.ssl.enabled", Boolean.class, false)) {
            throw new IllegalStateException("Production requires HTTPS and a single trusted HTTPS origin");
        }
        origins = List.of(origin.toString());
    }

    private CorsFilter cors(ObjectMapper mapper, RequestMatcher cookieEndpoints) {
        var config = new CorsConfiguration();
        config.setAllowedOrigins(origins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Accept", "Content-Type", "Authorization", "X-XSRF-TOKEN"));
        config.setAllowCredentials(true);
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/v1/**", config);
        var filter = new CorsFilter(source);
        var processor = new DefaultCorsProcessor();
        filter.setCorsProcessor((policy, request, response) -> {
            var origin = request.getHeader("Origin");
            boolean cookiePost = cookieEndpoints.matches(request);
            if ((origin != null && !origins.contains(origin))
                    || (cookiePost && (origin == null || request.getHeader("X-XSRF-TOKEN") == null))) {
                ApiExceptionHandler.writeSecurityError(response, mapper, ApiException.Code.FORBIDDEN);
                return false;
            }
            return processor.processRequest(policy, request, response);
        });
        return filter;
    }

    @Bean
    SecurityFilterChain security(HttpSecurity http, AccessTokens tokens, ObjectMapper mapper) throws Exception {
        AuthenticationEntryPoint unauthorized = (req, res, ex) ->
                ApiExceptionHandler.writeSecurityError(res, mapper, ApiException.Code.UNAUTHORIZED);
        AccessDeniedHandler forbidden = (req, res, ex) ->
                ApiExceptionHandler.writeSecurityError(res, mapper, ApiException.Code.FORBIDDEN);

        var paths = PathPatternRequestMatcher.withDefaults();
        var cookieEndpoints = new OrRequestMatcher(
                paths.matcher(HttpMethod.POST, "/api/v1/auth/login"),
                paths.matcher(HttpMethod.POST, "/api/v1/auth/refresh"),
                paths.matcher(HttpMethod.POST, "/api/v1/auth/logout"));
        var csrf = new CookieCsrfTokenRepository();
        csrf.setCookieCustomizer(c -> c.httpOnly(true).secure(production).sameSite("Strict").path("/api/v1/auth"));

        return http.sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .requestCache(cache -> cache.disable())
                .logout(logout -> logout.disable())
                .addFilterBefore(cors(mapper, cookieEndpoints), CsrfFilter.class)
                .csrf(c -> c.csrfTokenRepository(csrf).requireCsrfProtectionMatcher(cookieEndpoints))
                .exceptionHandling(e -> e.authenticationEntryPoint(unauthorized).accessDeniedHandler(forbidden))
                .oauth2ResourceServer(o -> o.jwt(j -> j.decoder(tokens::decode))
                        .authenticationEntryPoint(unauthorized).accessDeniedHandler(forbidden))
                .authorizeHttpRequests(a -> {
                    if (!production) {
                        a.requestMatchers(HttpMethod.GET, "/swagger-ui/**", "/swagger-ui.html",
                                "/v3/api-docs", "/v3/api-docs/**", "/v3/api-docs.yaml").permitAll();
                    }
                    a
                        .requestMatchers(HttpMethod.GET, "/api/v1/auth/check-email", "/api/v1/auth/check-nickname",
                                "/api/v1/auth/csrf", "/api/v1/public/reviews/{slug}",
                                "/api/v1/public/reviews/{slug}/images/{image}").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/auth/signup").permitAll()
                        .requestMatchers(cookieEndpoints).permitAll()
                        .anyRequest().authenticated();
                })
                .build();
    }
}
