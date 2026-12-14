package com.dayview.review;

import com.dayview.common.ApiException;
import com.dayview.security.CurrentUser;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class ReviewImages {
    private final JdbcTemplate db;
    private final boolean ready;

    public ReviewImages(JdbcTemplate db) {
        this.db = db;
        // Keep text-only installations readable before the manual migration.
        ready = db.queryForObject("""
            SELECT COUNT(*) FROM information_schema.tables
            WHERE table_schema=DATABASE() AND table_name='review_images'
            """, Integer.class) == 1;
    }

    Map<Long, List<String>> ids(List<Long> reviews) {
        if (!ready || reviews.isEmpty()) return Map.of();
        var result = new HashMap<Long, List<String>>();
        String params = String.join(",", Collections.nCopies(reviews.size(), "?"));
        db.query("SELECT review_id,image_id FROM review_images WHERE review_id IN (" + params
                + ") ORDER BY position_index", rs -> {
            result.computeIfAbsent(rs.getLong(1), k -> new ArrayList<>()).add(rs.getString(2));
        }, reviews.toArray());
        return result;
    }

    List<String> sharedIds(String slug) {
        if (!ready) return List.of();
        return db.queryForList("""
            SELECT image_id FROM review_images i JOIN reviews r ON i.review_id=r.id
            WHERE r.share_slug=? AND r.visibility='PUBLIC' ORDER BY position_index
            """, String.class, slug);
    }

    void replace(long id, List<String> keep, List<PhotoCodec.Data> photos) {
        if (!ready) throw new ApiException(ApiException.Code.IMAGE_STORAGE_UNAVAILABLE, Map.of());
        List<String> existing = ids(List.of(id)).getOrDefault(id, List.of());
        if (keep.size() + photos.size() > 3 || !existing.stream().filter(keep::contains).toList().equals(keep))
            throw ApiException.invalid("images");
        int position = 0;
        for (var old : existing) {
            if (keep.contains(old))
                db.update("UPDATE review_images SET position_index=? WHERE review_id=? AND image_id=?", position++, id, old);
            else db.update("DELETE FROM review_images WHERE review_id=? AND image_id=?", id, old);
        }
        for (var photo : photos)
            db.update("INSERT INTO review_images(image_id,review_id,position_index,photo,thumbnail) VALUES(?,?,?,?,?)",
                    UUID.randomUUID().toString(), id, position++, photo.photo(), photo.thumbnail());
    }

    byte[] read(Long id, String slug, String image, boolean thumbnail) {
        if (!ready || !image.matches("[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}")
                || (slug != null && !slug.matches("[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}")))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        String sql = "SELECT " + (thumbnail ? "i.thumbnail" : "i.photo")
                + " FROM review_images i JOIN reviews r ON r.id=i.review_id WHERE i.image_id=? AND ";
        var rows = slug == null
                ? db.queryForList(sql + "r.id=? AND r.user_id=?", byte[].class, image, id, CurrentUser.id())
                : db.queryForList(sql + "r.visibility='PUBLIC' AND r.share_slug=?", byte[].class, image, slug);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return rows.getFirst();
    }
}
