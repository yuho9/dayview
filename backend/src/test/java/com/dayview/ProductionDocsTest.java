package com.dayview;

import com.dayview.security.AccessTokens;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.MockMvcPrint;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {"server.ssl.enabled=true", "DAYVIEW_ORIGIN=https://app.example.invalid"})
@ActiveProfiles("prod")
@AutoConfigureMockMvc(print = MockMvcPrint.NONE)
@EnabledIfEnvironmentVariable(named = "DAYVIEW_ISOLATED_TEST", matches = "true")
@EnabledIfEnvironmentVariable(named = "DB_URL", matches = "jdbc:mysql://127[.]0[.]0[.]1:[1-9][0-9]{4}/dayview")
class ProductionDocsTest {
    @Autowired MockMvc http;
    @Autowired AccessTokens tokens;

    @Test
    void productionHasNoDocsEvenForAuthenticatedUsers() throws Exception {
        String auth = "Bearer " + tokens.issue(1L);
        http.perform(get("/api/v1/users/me").secure(true).header("Authorization", auth))
                .andExpect(status().isOk());
        for (String path : java.util.List.of("/swagger-ui/index.html", "/v3/api-docs")) {
            http.perform(get(path).secure(true).header("Authorization", auth))
                    .andExpect(status().isNotFound());
        }
    }
}
