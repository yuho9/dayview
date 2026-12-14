-- 개발 전용. 로그인 불가 표식과 고정 테스트 UUID를 사용한다. 등록·수정 시각은 UTC.
USE dayview;
SET NAMES utf8mb4;
START TRANSACTION;
INSERT INTO users (id, email, password_hash, nickname, created_at, updated_at) VALUES
  (1,'one@example.invalid','!disabled','예시회원1','2026-12-01','2026-12-01'),
  (2,'two@example.invalid','!disabled','예시회원2','2026-12-01','2026-12-01');

INSERT INTO reviews (id, user_id, category_id, title, content, rating, experienced_date,
                     experienced_time, visibility, share_slug, created_at, updated_at) VALUES
  (1, 1, 1, '점심 국수', '따뜻한 국물이 좋았다.', 5, '2026-12-10', '12:30', 'PRIVATE', NULL, '2026-12-10 12:00:00', '2026-12-10 12:00:00'),
  (2, 1, 2, '저녁 산책', NULL, 4, '2026-12-10', '19:00', 'PUBLIC', '00000000-0000-4000-8000-000000000002', '2026-12-10 12:00:00', '2026-12-10 12:00:00'),
  (3, 1, 2, '도서관 공부', '새로운 문법 정리', 3, '2026-12-09', NULL, 'PRIVATE', NULL, '2026-12-09 12:00:00', '2026-12-09 12:00:00'),
  (4, 1, 2, '비 오는 아침', NULL, 2, '2026-12-10', NULL, 'PRIVATE', NULL, '2026-12-10 12:00:00', '2026-12-10 12:00:00'),
  (5, 1, 1, '식은 커피', '너무 쓰다.', 1, '2026-12-08', '09:00', 'PRIVATE', NULL, '2026-12-08 12:00:00', '2026-12-08 12:00:00'),
  (6, 1, 2, 'TypeScript 실습', '배열 검색 완성', 5, '2026-12-11', '00:00', 'PUBLIC', '00000000-0000-4000-8000-000000000006', '2026-12-11 12:00:00', '2026-12-11 12:00:00'),
  (7, 1, 4, '주말 독서', NULL, 4, '2026-12-07', NULL, 'PUBLIC', '00000000-0000-4000-8000-000000000007', '2026-12-07 12:00:00', '2026-12-07 12:00:00'),
  (8, 2, 2, '다른 회원의 산책', '분리 확인', 5, '2026-12-11', '19:00', 'PRIVATE', NULL, '2026-12-11 12:00:00', '2026-12-11 12:00:00');

INSERT INTO review_emotions (review_id, emotion_id) VALUES
  (1, 1), (1, 2), (2, 3), (3, 4), (3, 2), (5, 4), (6, 2), (8, 1);
COMMIT;
