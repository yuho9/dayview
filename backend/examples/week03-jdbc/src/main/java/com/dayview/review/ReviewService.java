package com.dayview.review;

import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ReviewService {
    // Fixed owner of the WEEK 02 fixtures. Never accept a caller-supplied owner.
    private static final long DEV_OWNER = 1L;
    private static final Set<String> FIELDS = Set.of("title", "content", "rating", "categoryId",
            "emotionIds", "experiencedDate", "experiencedTime", "visibility");
    private final ReviewRepository repository;

    public ReviewService(ReviewRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> list(Long categoryId, int page, int size) {
        if (page < 0 || size < 1 || size > 100 || (categoryId != null && categoryId < 1)) {
            throw badRequest();
        }
        long count = repository.count(DEV_OWNER, categoryId);
        var items = repository.list(DEV_OWNER, categoryId, size, (long) page * size);
        return Map.of("items", items, "page", page, "size", size,
                "totalElements", count, "totalPages", Math.ceilDiv(count, size));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> detail(long id) {
        if (id < 1) throw badRequest();
        return repository.find(DEV_OWNER, id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @Transactional
    public Map<String, Object> create(Map<String, Object> body) {
        if (!FIELDS.containsAll(body.keySet()) || !"PRIVATE".equals(body.getOrDefault("visibility", "PRIVATE"))) {
            throw badRequest();
        }
        String title = text(body.get("title"), 50);
        if (title == null || title.isBlank()) throw badRequest();
        String content = text(body.get("content"), 1000);
        long rating = positiveNumber(body.get("rating"));
        if (rating > 5) throw badRequest();
        long category = positiveNumber(body.get("categoryId"));
        if (!(body.get("emotionIds") instanceof List<?> ids)) throw badRequest();
        Set<Long> emotions = new LinkedHashSet<>();
        for (Object id : ids) {
            if (!emotions.add(positiveNumber(id))) throw badRequest();
        }

        String date = text(body.get("experiencedDate"), 10);
        String time = text(body.get("experiencedTime"), 5);
        if (date == null || !date.matches("[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}")
                || (time != null && !time.matches("[0-9]{2}:[0-9]{2}"))) {
            throw badRequest();
        }
        LocalDate day;
        LocalTime clock;
        try {
            day = LocalDate.parse(date);
            clock = time == null ? null : LocalTime.parse(time);
        } catch (DateTimeException ex) {
            throw badRequest();
        }

        if (!repository.categoryExists(category) || !repository.allEmotionsExist(emotions)) {
            throw badRequest();
        }
        long id = repository.insert(DEV_OWNER, category, title.strip(), content, (int) rating, day, clock);
        repository.linkEmotions(id, emotions);
        return detail(id);
    }

    private static String text(Object value, int limit) {
        if (value == null) return null;
        if (!(value instanceof String s) || s.codePointCount(0, s.length()) > limit) throw badRequest();
        return s;
    }

    private static long positiveNumber(Object value) {
        if (!(value instanceof Integer || value instanceof Long)) throw badRequest();
        long n = ((Number) value).longValue();
        if (n < 1) throw badRequest();
        return n;
    }

    private static ResponseStatusException badRequest() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }
}
