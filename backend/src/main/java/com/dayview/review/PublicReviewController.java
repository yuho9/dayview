package com.dayview.review;

import com.dayview.common.ApiResponse;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@Profile({"dev", "prod"})
@RestController
public class PublicReviewController {
    private final ReviewService service;

    public PublicReviewController(ReviewService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/public/reviews/{slug}")
    public ApiResponse<PublicReviewResponse> shared(@PathVariable String slug, HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store");
        response.setHeader("X-Robots-Tag", "noindex, nofollow");
        return new ApiResponse<>(service.shared(slug));
    }
}
