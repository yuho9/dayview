package com.dayview.emotion;

import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@Profile("dev")
@RestController
public class EmotionController {
    private final EmotionService service;

    public EmotionController(EmotionService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/emotions")
    public Map<String, Object> list() {
        return Map.of("data", service.list());
    }
}
