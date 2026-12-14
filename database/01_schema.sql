-- MySQL 8.0.46 / 신규 또는 비어 있는 로컬 dayview 전용. 오류 시 중단한다.
CREATE DATABASE IF NOT EXISTS dayview CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE dayview;
SET NAMES utf8mb4;

CREATE TABLE users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nickname VARCHAR(30) NOT NULL UNIQUE,
  created_at DATETIME(6) NOT NULL,
  updated_at DATETIME(6) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE categories (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(30) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE emotion_tags (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(30) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE reviews (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  category_id BIGINT NOT NULL,
  title VARCHAR(50) NOT NULL,
  content VARCHAR(1000) NULL,
  rating TINYINT NOT NULL,
  experienced_date DATE NOT NULL,
  experienced_time TIME NULL,
  visibility VARCHAR(10) COLLATE utf8mb4_0900_bin NOT NULL DEFAULT 'PRIVATE',
  share_slug CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL UNIQUE,
  created_at DATETIME(6) NOT NULL,
  updated_at DATETIME(6) NOT NULL,
  KEY ix_owner_date (user_id, experienced_date, experienced_time, id),
  KEY ix_owner_category (user_id, category_id, experienced_date),
  KEY ix_category (category_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  CONSTRAINT ck_title CHECK (CHAR_LENGTH(TRIM(title)) BETWEEN 1 AND 50),
  CONSTRAINT ck_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT ck_time CHECK (experienced_time IS NULL OR
    (experienced_time BETWEEN '00:00:00' AND '23:59:00' AND SECOND(experienced_time) = 0)),
  CONSTRAINT ck_visibility CHECK (visibility IN ('PRIVATE', 'PUBLIC')),
  CONSTRAINT ck_share CHECK (
    (visibility = 'PRIVATE' AND share_slug IS NULL) OR
    (visibility = 'PUBLIC' AND share_slug IS NOT NULL AND CHAR_LENGTH(share_slug) = 36
      AND REGEXP_LIKE(share_slug, '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$', 'c'))
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE review_emotions (
  review_id BIGINT NOT NULL,
  emotion_id BIGINT NOT NULL,
  PRIMARY KEY (review_id, emotion_id),
  KEY ix_emotion_review (emotion_id, review_id),
  FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE,
  FOREIGN KEY (emotion_id) REFERENCES emotion_tags(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE refresh_sessions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  expires_at DATETIME(6) NOT NULL,
  revoked_at DATETIME(6) NULL,
  created_at DATETIME(6) NOT NULL,
  KEY ix_session_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT ck_hash CHECK (REGEXP_LIKE(token_hash, '^[0-9a-f]{64}$', 'c'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
