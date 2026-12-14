package com.dayview.review;

import com.dayview.category.Category;
import com.dayview.category.CategoryRepository;
import com.dayview.common.ApiException;
import com.dayview.emotion.EmotionTag;
import com.dayview.common.NamedResponse;
import com.dayview.common.PageResponse;
import com.dayview.emotion.EmotionRepository;
import com.dayview.user.UserRepository;
import com.dayview.security.CurrentUser;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class ReviewService {
    private static final Sort NEWEST = Sort.by(Sort.Direction.DESC, "experiencedDate", "experiencedTime", "id");

    private final ReviewRepository reviews;
    private final ReviewEmotionRepository links;
    private final CategoryRepository categories;
    private final EmotionRepository emotions;
    private final ReviewImages images;
    private final UserRepository users;

    public ReviewService(ReviewRepository reviews, ReviewEmotionRepository links,
                         CategoryRepository categories, EmotionRepository emotions, UserRepository users, ReviewImages images) {
        this.images = images;
        this.reviews = reviews;
        this.links = links;
        this.categories = categories;
        this.emotions = emotions;
        this.users = users;
    }

    public record Summary(long totalCount, Double averageRating) {
        static Summary from(ReviewRepository.Totals totals) {
            return new Summary(totals.count(), totals.count() == 0 ? null
                    : (double) totals.ratingSum() / totals.count());
        }
    }

    public Summary summary() {
        return Summary.from(reviews.totals(CurrentUser.id()));
    }

    public List<ReviewRepository.DayCount> calendar(String month) {
        if (!month.matches("[1-9][0-9]{3}-(0[1-9]|1[0-2])")) throw badRequest();
        var range = java.time.YearMonth.parse(month);
        return reviews.calendar(CurrentUser.id(), range.atDay(1), range.atEndOfMonth());
    }

    public PageResponse<ReviewResponse> search(ReviewFilter filter, int page, int size) {
        filter.validate();
        if (page < 0 || size < 1 || size > 100) throw badRequest();
        var request = PageRequest.of(page, size, NEWEST);
        long count = reviews.countMatches(CurrentUser.id(), filter);
        long pages = Math.ceilDiv(count, size);
        if (request.getOffset() >= count) return new PageResponse<>(List.of(), page, size, count, pages);

        var rows = reviews.matches(CurrentUser.id(), filter, request);
        return new PageResponse<>(responses(rows), page, size, count, pages);
    }

    public PublicReviewResponse shared(String slug) {
        if (!slug.matches("[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}"))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        var rows = reviews.shared(slug);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        var first = rows.getFirst();
        return new PublicReviewResponse(first.title(), first.content(), first.rating(), first.category(),
                rows.stream().map(ReviewRepository.PublicRow::emotion).filter(Objects::nonNull).toList(),
                first.day(), images.sharedIds(slug));
    }

    public ReviewResponse detail(long id) {
        if (id < 1) throw badRequest();
        var review = reviews.findByIdAndUserId(id, CurrentUser.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return responses(List.of(review)).getFirst();
    }

    private List<ReviewResponse> responses(List<Review> rows) {
        if (rows.isEmpty()) return List.of();
        var ids = rows.stream().map(Review::getId).toList();
        var photos = images.ids(ids);
        Map<Long, List<NamedResponse>> grouped = new HashMap<>();
        for (var tag : links.findTags(CurrentUser.id(), ids)) {
            grouped.computeIfAbsent(tag.reviewId(), key -> new ArrayList<>())
                    .add(new NamedResponse(tag.emotionId(), tag.name()));
        }
        return rows.stream().map(row -> ReviewResponse.from(row,
                grouped.getOrDefault(row.getId(), List.of()), photos.getOrDefault(row.getId(), List.of()))).toList();
    }

    private record Values(Category category, List<EmotionTag> tags, LocalDate day, LocalTime clock) {}

    private Values validate(CreateReviewRequest input) {
        if (!"PRIVATE".equals(input.visibility) && !"PUBLIC".equals(input.visibility)) throw ApiException.invalid("visibility");
        if (new HashSet<>(input.emotionIds).size() != input.emotionIds.size())
            throw ApiException.invalid("emotionIds");

        LocalDate day;
        LocalTime clock;
        if (!input.experiencedDate.matches("[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}"))
            throw ApiException.invalid("experiencedDate");
        try {
            day = LocalDate.parse(input.experiencedDate);
        } catch (DateTimeException ex) {
            throw ApiException.invalid("experiencedDate");
        }
        if (input.experiencedTime != null && !input.experiencedTime.matches("[0-9]{2}:[0-9]{2}"))
            throw ApiException.invalid("experiencedTime");
        try {
            clock = input.experiencedTime == null ? null : LocalTime.parse(input.experiencedTime);
        } catch (DateTimeException ex) {
            throw ApiException.invalid("experiencedTime");
        }
        var category = categories.findById(input.categoryId).orElseThrow(() -> ApiException.invalid("categoryId"));
        var tags = emotions.findAllById(input.emotionIds);
        if (tags.size() != input.emotionIds.size()) throw ApiException.invalid("emotionIds");
        return new Values(category, tags, day, clock);
    }

    @Transactional
    public ReviewResponse create(CreateReviewRequest input) {
        var values = validate(input);
        var saved = new Review(users.getReferenceById(CurrentUser.id()), values.category(),
                input.title.strip(), input.content, input.rating, values.day(), values.clock());
        saved.changeVisibility(input.visibility);
        reviews.save(saved);
        links.insert(saved, values.tags());
        return detail(saved.getId());
    }

    private Review lockOwned(long id) {
        if (id < 1) throw ApiException.invalid("id");
        return reviews.lockOwned(id, CurrentUser.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @Transactional
    public ReviewResponse update(long id, UpdateReviewRequest input) {
        var review = lockOwned(id);
        var values = validate(input);
        review.revise(values.category(), input.title.strip(), input.content,
                input.rating, values.day(), values.clock());
        review.changeVisibility(input.visibility);
        links.replace(review, values.tags());
        return detail(id);
    }

    @Transactional
    public void delete(long id) {
        reviews.delete(lockOwned(id));
    }

    @Transactional
    public ReviewResponse saveWithImages(Long id, CreateReviewRequest input, List<String> keep,
                                         List<PhotoCodec.Data> additions) {
        var saved = id == null ? create(input) : update(id, (UpdateReviewRequest) input);
        images.replace(saved.id(), keep, additions);
        return detail(saved.id());
    }

    public List<ReviewRepository.CategoryCount> counts(String month) {
        if (month == null) return reviews.counts(CurrentUser.id(), LocalDate.of(1000,1,1), LocalDate.of(9999,12,31));
        if (!month.matches("[1-9][0-9]{3}-(0[1-9]|1[0-2])")) throw badRequest();
        var range = java.time.YearMonth.parse(month);
        return reviews.counts(CurrentUser.id(), range.atDay(1), range.atEndOfMonth());
    }

    private static ResponseStatusException badRequest() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }
}
