package com.dayview.user;

import com.dayview.common.SecurityConfig;
import com.dayview.security.AccessTokens;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.security.SecureRandom;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.MockMvcPrint;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {AuthController.class, ProfileController.class},
        properties = {"server.ssl.enabled=true", "DAYVIEW_ORIGIN=https://app.example.invalid"})
@AutoConfigureMockMvc(print = MockMvcPrint.NONE)
@Import({SecurityConfig.class, AccessTokens.class})
@ActiveProfiles("prod")
class SecurityContractTest {
    @Autowired MockMvc http;
    @Autowired ObjectMapper json;
    @MockitoBean AuthService auth;
    @MockitoBean SessionService sessions;

    @DynamicPropertySource
    static void key(DynamicPropertyRegistry registry) {
        byte[] bytes = new byte[48];
        new SecureRandom().nextBytes(bytes);
        registry.add("JWT_SECRET", () -> Base64.getEncoder().encodeToString(bytes));
    }

    @Test
    void productionDoesNotExposeDocumentationAnonymously() throws Exception {
        for (String path : java.util.List.of("/swagger-ui/index.html", "/v3/api-docs")) {
            http.perform(get(path)).andExpect(status().isUnauthorized());
        }
    }

    @Test
    void deniesAnonymousProfileAndUntrustedCookieOperations() throws Exception {
        http.perform(get("/api/v1/users/me")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));
        for (String origin : new String[]{"https://app.example.invalid", "https://other.example.invalid"}) {
            http.perform(post("/api/v1/auth/refresh").header("Origin", origin))
                    .andExpect(status().isForbidden()).andExpect(jsonPath("$.error.code").value("FORBIDDEN"));
        }
        verifyNoInteractions(auth, sessions);
    }

    @Test
    void productionCookieDeletionRequiresCsrfAndUsesSecurePath() throws Exception {
        var result = http.perform(get("/api/v1/auth/csrf")).andExpect(status().isOk())
                .andReturn().getResponse();
        var csrf = result.getCookie("XSRF-TOKEN");
        assertTrue(csrf != null && csrf.isHttpOnly() && csrf.getSecure());
        var header = json.readTree(result.getContentAsByteArray()).path("data").path("csrfToken").asText();
        var logout = http.perform(post("/api/v1/auth/logout").cookie(csrf)
                        .header("Origin", "https://app.example.invalid").header("X-XSRF-TOKEN", header))
                .andExpect(status().isNoContent()).andReturn().getResponse();
        var cookie = logout.getHeader("Set-Cookie");
        assertTrue(cookie != null && cookie.contains("Secure") && cookie.contains("HttpOnly")
                && cookie.contains("SameSite=Strict") && cookie.contains("Path=/api/v1/auth")
                && cookie.contains("Max-Age=0"));
    }
}
