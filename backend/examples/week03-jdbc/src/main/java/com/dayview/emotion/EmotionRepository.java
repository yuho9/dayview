package com.dayview.emotion;

import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class EmotionRepository {
    private final JdbcTemplate jdbc;

    public EmotionRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Map<String, Object>> findAll() {
        return jdbc.query("SELECT id, name FROM emotion_tags ORDER BY id",
                (rs, row) -> Map.of("id", rs.getLong("id"), "name", rs.getString("name")));
    }
}
