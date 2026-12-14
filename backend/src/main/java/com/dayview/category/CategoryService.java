package com.dayview.category;

import com.dayview.common.NamedResponse;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoryService {
    private final CategoryRepository repository;

    public CategoryService(CategoryRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<NamedResponse> list() {
        return repository.findAll(Sort.by("id")).stream()
                .map(item -> new NamedResponse(item.getId(), item.getName())).toList();
    }
}
