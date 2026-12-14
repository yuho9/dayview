package com.dayview.review;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class ReviewRepository {
    private static final String SELECT = """
            SELECT r.id, r.title, r.content, r.rating, c.id AS category_id, c.name AS category_name,
                   r.experienced_date, TIME_FORMAT(r.experienced_time, '%H:%i') AS experienced_time,
                   r.visibility, r.share_slug, r.created_at, r.updated_at
            FROM reviews r JOIN categories c ON c.id = r.category_id
            WHERE r.user_id = ?
            """;
    private static final String CATEGORY = " AND r.category_id = ?";
    private static final String ORDER = """
             ORDER BY r.experienced_date DESC, r.experienced_time DESC, r.id DESC LIMIT ? OFFSET ?
            """;
    private final JdbcTemplate jdbc;

    public ReviewRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    long count(long owner, Long category) {
        String sql = "SELECT COUNT(*) FROM reviews r WHERE r.user_id = ?";
        return category == null
                ? jdbc.queryForObject(sql, Long.class, owner)
                : jdbc.queryForObject(sql + CATEGORY, Long.class, owner, category);
    }

    List<Map<String, Object>> list(long owner, Long category, int size, long offset) {
        return category == null
                ? fetch(SELECT + ORDER, owner, size, offset)
                : fetch(SELECT + CATEGORY + ORDER, owner, category, size, offset);
    }

    Optional<Map<String, Object>> find(long owner, long id) {
        return fetch(SELECT + " AND r.id = ?", owner, id).stream().findFirst();
    }

    // Fetch tags only after paging reviews so multiple tags never duplicate a review.
    private List<Map<String, Object>> fetch(String sql, long owner, Object... args) {
        List<Object> params = new ArrayList<>();
        params.add(owner);
        Collections.addAll(params, args);
        var rows = jdbc.query(sql, ReviewRepository::mapReview, params.toArray());
        if (rows.isEmpty()) return rows;

        Map<Long, List<Map<String, Object>>> tags = new HashMap<>();
        for (var row : rows) {
            var list = new ArrayList<Map<String, Object>>();
            tags.put((Long) row.get("id"), list);
            row.put("emotions", list);
        }
        String tagSql = """
                SELECT re.review_id, e.id, e.name FROM review_emotions re
                JOIN emotion_tags e ON e.id = re.emotion_id
                JOIN reviews r ON r.id = re.review_id
                WHERE r.user_id = ? AND re.review_id IN (%s)
                ORDER BY re.review_id, e.id
                """.formatted(placeholders(rows.size()));
        List<Object> tagParams = new ArrayList<>();
        tagParams.add(owner);
        tagParams.addAll(tags.keySet());
        jdbc.query(tagSql, rs -> {
            tags.get(rs.getLong("review_id")).add(Map.of(
                    "id", rs.getLong("id"), "name", rs.getString("name")));
        }, tagParams.toArray());
        return rows;
    }

    private static Map<String, Object> mapReview(ResultSet rs, int index) throws SQLException {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", rs.getLong("id"));
        row.put("title", rs.getString("title"));
        row.put("content", rs.getString("content"));
        row.put("rating", rs.getInt("rating"));
        row.put("category", Map.of("id", rs.getLong("category_id"), "name", rs.getString("category_name")));
        row.put("experiencedDate", rs.getString("experienced_date"));
        row.put("experiencedTime", rs.getString("experienced_time"));
        row.put("visibility", rs.getString("visibility"));
        row.put("shareSlug", rs.getString("share_slug"));
        row.put("createdAt", rs.getObject("created_at", LocalDateTime.class).toInstant(ZoneOffset.UTC).toString());
        row.put("updatedAt", rs.getObject("updated_at", LocalDateTime.class).toInstant(ZoneOffset.UTC).toString());
        return row;
    }

    boolean categoryExists(long category) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM categories WHERE id = ?", Long.class, category) == 1;
    }

    boolean allEmotionsExist(Set<Long> ids) {
        if (ids.isEmpty()) return true;
        String sql = "SELECT COUNT(*) FROM emotion_tags WHERE id IN (" + placeholders(ids.size()) + ")";
        return jdbc.queryForObject(sql, Long.class, ids.toArray()) == ids.size();
    }

    private static String placeholders(int count) {
        return String.join(",", Collections.nCopies(count, "?"));
    }

    long insert(long owner, long category, String title, String content, int rating,
                LocalDate day, LocalTime time) {
        String sql = """
                INSERT INTO reviews (user_id, category_id, title, content, rating, experienced_date,
                                     experienced_time, visibility, share_slug, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'PRIVATE', NULL, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
                """;
        var keys = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, owner);
            ps.setLong(2, category);
            ps.setString(3, title);
            ps.setString(4, content);
            ps.setInt(5, rating);
            ps.setObject(6, day);
            ps.setObject(7, time);
            return ps;
        }, keys);
        return Objects.requireNonNull(keys.getKey(), "Missing review id").longValue();
    }

    void linkEmotions(long review, Set<Long> emotions) {
        if (emotions.isEmpty()) return;
        jdbc.batchUpdate("INSERT INTO review_emotions (review_id, emotion_id) VALUES (?, ?)",
                emotions, 100, (ps, emotion) -> {
                    ps.setLong(1, review);
                    ps.setLong(2, emotion);
                });
    }
}
