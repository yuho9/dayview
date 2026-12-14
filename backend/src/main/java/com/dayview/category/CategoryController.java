package com.dayview.category;

import com.dayview.common.ApiResponse;
import com.dayview.common.NamedResponse;
import java.util.List;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@Profile({"dev", "prod"})
@RestController
public class CategoryController {
    private final CategoryService service;

    public CategoryController(CategoryService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/categories")
    public ApiResponse<List<NamedResponse>> list() {
        return new ApiResponse<>(service.list());
    }
}
