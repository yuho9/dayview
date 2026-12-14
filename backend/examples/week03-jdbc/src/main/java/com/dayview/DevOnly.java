package com.dayview;

import java.util.Arrays;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.boot.web.servlet.server.ConfigurableServletWebServerFactory;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

// No authenticated mode exists yet. Never start the HTTP app outside local dev.
@Component
class DevOnly implements WebServerFactoryCustomizer<ConfigurableServletWebServerFactory> {
    private final Environment environment;

    DevOnly(Environment environment) {
        this.environment = environment;
    }

    @Override
    public void customize(ConfigurableServletWebServerFactory server) {
        if (!Arrays.equals(environment.getActiveProfiles(), new String[]{"dev"})
                || !"127.0.0.1".equals(environment.getProperty("server.address"))) {
            throw new IllegalStateException("DAYVIEW requires only the dev profile and IPv4 loopback");
        }
        String url = environment.getRequiredProperty("spring.datasource.url");
        if (!url.matches("jdbc:mysql://(127[.]0[.]0[.]1|localhost):[0-9]+/dayview")
                || !"dayview_app".equals(environment.getRequiredProperty("spring.datasource.username"))
                || environment.getRequiredProperty("spring.datasource.password").isBlank()) {
            throw new IllegalStateException("Set the local dayview database URL and dedicated app credentials");
        }
    }
}
