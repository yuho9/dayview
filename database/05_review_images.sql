-- Manual migration for dayview only. Do not run on startup.
USE dayview;
CREATE TABLE review_images (
  image_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  review_id BIGINT NOT NULL,
  position_index TINYINT NOT NULL,
  photo MEDIUMBLOB NOT NULL,
  thumbnail MEDIUMBLOB NOT NULL,
  CONSTRAINT uq_review_position UNIQUE (review_id, position_index),
  CONSTRAINT ck_image_slot CHECK (position_index BETWEEN 0 AND 2),
  CONSTRAINT fk_image_review FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
) ENGINE=InnoDB;
