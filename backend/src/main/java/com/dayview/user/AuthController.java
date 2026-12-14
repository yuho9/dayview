package com.dayview.user;

import com.dayview.common.ApiResponse;
import com.dayview.security.AccessTokens;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Duration;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.http.*;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@Profile({"dev", "prod"})
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private static final String COOKIE = "dayview_refresh";
    private final AuthService auth;
    private final SessionService sessions;
    private final boolean secure;

    public AuthController(AuthService auth, SessionService sessions, Environment env) {
        this.auth = auth;
        this.sessions = sessions;
        secure = env.matchesProfiles("prod");
    }

    public record LoginRequest(String email, @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) String password) {
        @Override public String toString() { return "LoginRequest[redacted]"; }
    }

    public record AccessResponse(String accessToken, String tokenType, long expiresIn) {
        @Override public String toString() { return "AccessResponse[redacted]"; }
    }

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<UserResponse> signup(@RequestBody SignUpRequest request) {
        return new ApiResponse<>(auth.signup(request));
    }

    @GetMapping("/csrf")
    public ApiResponse<Map<String, String>> csrf(@io.swagger.v3.oas.annotations.Parameter(hidden = true) CsrfToken token) {
        return new ApiResponse<>(Map.of("csrfToken", token.getToken()));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AccessResponse>> login(@RequestBody LoginRequest body) {
        return tokens(sessions.login(body.email(), body.password()));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<AccessResponse>> refresh(@io.swagger.v3.oas.annotations.Parameter(hidden = true) @CookieValue(name = COOKIE, required = false) String raw) {
        return tokens(sessions.rotate(raw));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@io.swagger.v3.oas.annotations.Parameter(hidden = true) @CookieValue(name = COOKIE, required = false) String raw) {
        sessions.logout(raw);
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO)).build();
    }

    private String cookie(String value, Duration ttl) {
        return ResponseCookie.from(COOKIE, value).httpOnly(true).secure(secure).sameSite("Strict")
                .path("/api/v1/auth").maxAge(ttl).build().toString();
    }

    private ResponseEntity<ApiResponse<AccessResponse>> tokens(SessionService.Pair pair) {
        var data = new AccessResponse(pair.accessToken(), "Bearer", AccessTokens.TTL.toSeconds());
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cookie(pair.refreshToken(), SessionService.LIFETIME))
                .body(new ApiResponse<>(data));
    }
}
