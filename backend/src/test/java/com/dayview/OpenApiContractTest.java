package com.dayview;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.MockMvcPrint;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("dev")
@AutoConfigureMockMvc(print = MockMvcPrint.NONE)
@EnabledIfEnvironmentVariable(named = "DAYVIEW_ISOLATED_TEST", matches = "true")
@EnabledIfEnvironmentVariable(named = "DB_URL", matches = "jdbc:mysql://127[.]0[.]0[.]1:[1-9][0-9]{4}/dayview")
class OpenApiContractTest {
    @Autowired MockMvc http;
    @Autowired ObjectMapper mapper;
    @Autowired @Qualifier("requestMappingHandlerMapping") RequestMappingHandlerMapping mapping;

    @Test
    void documentedOperationsMatchLiveMappingsAndAuthenticationContracts() throws Exception {
        Set<String> routes = new TreeSet<>();
        mapping.getHandlerMethods().forEach((info, handler) -> info.getPatternValues().stream()
                .filter(path -> path.startsWith("/api/v1/")).forEach(path ->
                        info.getMethodsCondition().getMethods().forEach(method -> routes.add(method + " " + path))));

        var bytes = http.perform(get("/v3/api-docs")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        var spec = mapper.readTree(bytes);
        var documented = new TreeSet<String>();
        spec.path("paths").fields().forEachRemaining(path -> path.getValue().fields().forEachRemaining(entry -> {
            String route = entry.getKey().toUpperCase(Locale.ROOT) + " " + path.getKey();
            documented.add(route);
            var op = entry.getValue();
            var policy = op.path("security");
            if (path.getKey().matches("/api/v1/auth/(login|refresh|logout)")) {
                assertTrue(policy.path(0).has("CsrfHeader") && policy.path(0).has("CsrfCookie"), route);
                assertEquals(route.endsWith("/refresh"), policy.path(0).has("RefreshCookie"));
            } else if (path.getKey().matches("/api/v1/(auth|public)/.*")) {
                assertTrue(policy.isEmpty(), route);
            } else {
                assertTrue(policy.path(0).has("BearerJWT"), route);
                assertTrue(op.path("responses").has("401"), route);
            }
            String success = route.endsWith("/logout") || route.startsWith("DELETE ") ? "204"
                    : route.endsWith("/signup") || route.startsWith("POST /api/v1/reviews") ? "201" : "200";
            var response = op.path("responses").path(success);
            assertTrue(response.has("description"), route);
            assertEquals(!success.equals("204"), response.has("content"), route);
            assertTrue(op.path("responses").has("403") && op.path("responses").has("500"));
        }));
        assertEquals(routes, documented);
        assertEquals(24, routes.size());
        var models = spec.at("/components/schemas");
        assertEquals(5, models.at("/CreateReviewRequest/required").size());
        assertEquals(8, models.at("/UpdateReviewRequest/required").size());
        assertEquals(7, models.at("/PublicReviewResponse/properties").size());
    }
}
