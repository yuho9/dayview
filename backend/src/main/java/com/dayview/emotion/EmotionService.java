package com.dayview.emotion;

import com.dayview.common.NamedResponse;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EmotionService {
    private final EmotionRepository repository;

    public EmotionService(EmotionRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<NamedResponse> list() {
        return repository.findAll(Sort.by("id")).stream()
                .map(item -> new NamedResponse(item.getId(), item.getName())).toList();
    }
}
