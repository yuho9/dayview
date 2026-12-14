USE dayview;
SET NAMES utf8mb4;
-- 개발용 입력. 실제 서비스에서는 인증된 회원 ID와 바인딩된 입력을 사용한다.
SET @owner = 1, @review = 1, @rating = 5, @category = 2, @keyword = '산책',
    @slug = '00000000-0000-4000-8000-000000000002';

-- Q1 전체 목록과 카테고리
SELECT r.id, r.title, r.content, r.rating, c.id AS category_id, c.name AS category_name,
       r.experienced_date, TIME_FORMAT(r.experienced_time, '%H:%i') AS experienced_time,
       r.visibility, r.share_slug, r.created_at, r.updated_at
FROM reviews r JOIN categories c ON c.id = r.category_id
WHERE r.user_id = @owner
ORDER BY r.id;

-- Q2 최신순 첫 페이지
SELECT r.id, r.title, r.content, r.rating, c.id AS category_id, c.name AS category_name,
       r.experienced_date, TIME_FORMAT(r.experienced_time, '%H:%i') AS experienced_time,
       r.visibility, r.share_slug, r.created_at, r.updated_at
FROM reviews r JOIN categories c ON c.id = r.category_id
WHERE r.user_id = @owner
ORDER BY r.experienced_date DESC, r.experienced_time DESC, r.id DESC
LIMIT 6 OFFSET 0;

-- Q3 최신순 두 번째 페이지
SELECT r.id, r.title, r.content, r.rating, c.id AS category_id, c.name AS category_name,
       r.experienced_date, TIME_FORMAT(r.experienced_time, '%H:%i') AS experienced_time,
       r.visibility, r.share_slug, r.created_at, r.updated_at
FROM reviews r JOIN categories c ON c.id = r.category_id
WHERE r.user_id = @owner
ORDER BY r.experienced_date DESC, r.experienced_time DESC, r.id DESC
LIMIT 6 OFFSET 6;

-- Q4 제목 또는 본문 검색 (리터럴 부분 일치)
SELECT r.id, r.title, r.content, r.rating, c.id AS category_id, c.name AS category_name,
       r.experienced_date, TIME_FORMAT(r.experienced_time, '%H:%i') AS experienced_time,
       r.visibility, r.share_slug, r.created_at, r.updated_at
FROM reviews r JOIN categories c ON c.id = r.category_id
WHERE r.user_id = @owner
  AND (LOCATE(TRIM(@keyword), r.title) > 0 OR LOCATE(TRIM(@keyword), COALESCE(r.content, '')) > 0)
ORDER BY r.experienced_date DESC, r.experienced_time DESC, r.id DESC;

-- Q5 별점과 카테고리 (NULL이면 해당 조건 생략)
SELECT r.id, r.title, r.content, r.rating, c.id AS category_id, c.name AS category_name,
       r.experienced_date, TIME_FORMAT(r.experienced_time, '%H:%i') AS experienced_time,
       r.visibility, r.share_slug, r.created_at, r.updated_at
FROM reviews r JOIN categories c ON c.id = r.category_id
WHERE r.user_id = @owner
  AND (@rating IS NULL OR r.rating = @rating)
  AND (@category IS NULL OR r.category_id = @category)
ORDER BY r.experienced_date DESC, r.experienced_time DESC, r.id DESC;

-- Q6 감정 OR (빈 선택이면 EXISTS 조건 생략)
SELECT r.id, r.title, r.content, r.rating, c.id AS category_id, c.name AS category_name,
       r.experienced_date, TIME_FORMAT(r.experienced_time, '%H:%i') AS experienced_time,
       r.visibility, r.share_slug, r.created_at, r.updated_at
FROM reviews r JOIN categories c ON c.id = r.category_id
WHERE r.user_id = @owner
  AND EXISTS (
    SELECT 1 FROM review_emotions re
    WHERE re.review_id = r.id AND re.emotion_id IN (1, 2)
  )
ORDER BY r.experienced_date DESC, r.experienced_time DESC, r.id DESC;

-- Q7 내 상세
SELECT r.id, r.title, r.content, r.rating, c.id AS category_id, c.name AS category_name,
       r.experienced_date, TIME_FORMAT(r.experienced_time, '%H:%i') AS experienced_time,
       r.visibility, r.share_slug, r.created_at, r.updated_at
FROM reviews r JOIN categories c ON c.id = r.category_id
WHERE r.user_id = @owner AND r.id = @review;

-- Q8 내 상세의 감정 (0행이면 빈 배열)
SELECT e.id, e.name
FROM reviews r JOIN review_emotions re ON re.review_id = r.id
JOIN emotion_tags e ON e.id = re.emotion_id
WHERE r.user_id = @owner AND r.id = @review
ORDER BY e.id;

-- Q9 날짜별 개수
SELECT experienced_date, COUNT(*) AS review_count
FROM reviews WHERE user_id = @owner
GROUP BY experienced_date ORDER BY experienced_date DESC;

-- Q10 홈 집계
SELECT COUNT(*) AS review_count, AVG(rating) AS average_rating
FROM reviews WHERE user_id = @owner;

-- Q11 공유 화면 전용 (작성자와 내부 키 제외)
SELECT r.title, r.content, r.rating, c.name AS category_name,
       r.experienced_date, TIME_FORMAT(r.experienced_time, '%H:%i') AS experienced_time
FROM reviews r JOIN categories c ON c.id = r.category_id
WHERE r.visibility = 'PUBLIC' AND r.share_slug = CONVERT(@slug USING ascii) COLLATE ascii_bin;

-- Q12 감정 미선택
SELECT r.id, r.title, r.content, r.rating, c.id AS category_id, c.name AS category_name,
       r.experienced_date, TIME_FORMAT(r.experienced_time, '%H:%i') AS experienced_time,
       r.visibility, r.share_slug, r.created_at, r.updated_at
FROM reviews r JOIN categories c ON c.id = r.category_id
WHERE r.user_id = @owner
  AND NOT EXISTS (SELECT 1 FROM review_emotions re WHERE re.review_id = r.id)
ORDER BY r.experienced_date DESC, r.experienced_time DESC, r.id DESC;
