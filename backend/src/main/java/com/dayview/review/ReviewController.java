package com.dayview.review;

import com.dayview.common.ApiResponse;
import com.dayview.common.PageResponse;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.context.annotation.Profile;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Profile({"dev", "prod"})
@RestController
@RequestMapping("/api/v1/reviews")
public class ReviewController {
    private final ReviewService service;

    public ReviewController(ReviewService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<PageResponse<ReviewResponse>> list(
            @org.springdoc.core.annotations.ParameterObject @ModelAttribute ReviewFilter filter,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size) {
        return new ApiResponse<>(service.search(filter, page, size));
    }

    @GetMapping("/summary")
    public ApiResponse<ReviewService.Summary> summary() {
        return new ApiResponse<>(service.summary());
    }

    @GetMapping("/calendar")
    public ApiResponse<java.util.List<ReviewRepository.DayCount>> calendar(@RequestParam String month) {
        return new ApiResponse<>(service.calendar(month));
    }

    @GetMapping("/{id}")
    public ApiResponse<ReviewResponse> detail(@PathVariable long id) {
        return new ApiResponse<>(service.detail(id));
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<ReviewResponse>> create(@Valid @RequestBody CreateReviewRequest body) {
        var review = service.create(body);
        return ResponseEntity.created(URI.create("/api/v1/reviews/" + review.id()))
                .body(new ApiResponse<>(review));
    }

    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ApiResponse<ReviewResponse> update(@PathVariable long id, @Valid @RequestBody UpdateReviewRequest body) {
        return new ApiResponse<>(service.update(id, body));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
