package com.dayview.emotion;

import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class EmotionService {
    private final EmotionRepository repository;

    public EmotionService(EmotionRepository repository) {
        this.repository = repository;
    }

    public List<Map<String, Object>> list() {
        return repository.findAll();
    }
}
