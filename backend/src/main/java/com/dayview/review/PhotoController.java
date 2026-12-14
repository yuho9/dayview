package com.dayview.review;

import com.dayview.common.ApiException;
import com.dayview.common.ApiResponse;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.context.annotation.Profile;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@Profile({"dev", "prod"})
@RestController
@RequestMapping("/api/v1")
public class PhotoController {
    private final ReviewImages images;
    private final ReviewService service;

    public PhotoController(ReviewImages images, ReviewService service) {
        this.images = images;
        this.service = service;
    }

    private List<PhotoCodec.Data> decode(List<MultipartFile> files, int kept) {
        if (files == null) files = List.of();
        if (files.size() + kept > 3) throw ApiException.invalid("images");
        return files.stream().map(PhotoCodec::decode).toList();
    }

    @PostMapping(value="/reviews/illustrated", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ReviewResponse> createWithImages(@Valid @RequestPart("review") CreateReviewRequest review,
                                                       @RequestPart("files") List<MultipartFile> files) {
        return new ApiResponse<>(service.saveWithImages(null, review, List.of(), decode(files, 0)));
    }

    @PutMapping(value="/reviews/{id}/illustrated", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<ReviewResponse> editWithImages(@PathVariable long id,
            @Valid @RequestPart("review") UpdateReviewRequest review,
            @RequestPart("keep") List<String> keep,
            @RequestPart(value="files", required=false) List<MultipartFile> files) {
        return new ApiResponse<>(service.saveWithImages(id, review, keep, decode(files, keep.size())));
    }

    @GetMapping(value="/reviews/{id}/images/{image}", produces=MediaType.IMAGE_JPEG_VALUE)
    public byte[] privatePhoto(@PathVariable long id, @PathVariable String image,
            @RequestParam(defaultValue="false") boolean thumbnail, HttpServletResponse response) {
        response.setHeader("Cache-Control", "private, no-store");
        return images.read(id, null, image, thumbnail);
    }

    @GetMapping(value="/public/reviews/{slug}/images/{image}", produces=MediaType.IMAGE_JPEG_VALUE)
    public byte[] sharedPhoto(@PathVariable String slug, @PathVariable String image, HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store");
        response.setHeader("X-Robots-Tag", "noindex, nofollow, noimageindex");
        return images.read(null, slug, image, false);
    }

    @GetMapping("/reviews/category-counts")
    public ApiResponse<List<ReviewRepository.CategoryCount>> categoryCounts(@RequestParam(required=false) String month) {
        return new ApiResponse<>(service.counts(month));
    }
}
