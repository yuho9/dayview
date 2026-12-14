# Backend WEEK 01 · 일상 기록을 관계형 모델로 옮기기

[설계 개요와 seed](../database/README.md) · [ERD](../database/erd.md) · [컬럼 사전](../database/data-dictionary.md)

## 요구사항에서 관계 찾기

| 요구사항 | 관계형 개념과 DAYVIEW 적용 | 대안과 선택 이유 |
|---|---|---|
| 한 회원이 하루에 여러 건 작성 | users 1:N reviews. 리뷰마다 독립 PK를 부여한다 | 회원·날짜 복합 PK는 두 번째 기록을 막는다 |
| 카테고리 한 개 | categories 1:N reviews. category_id는 NOT NULL FK다 | 자유 입력보다 표기와 검색 조건을 통일하기 쉽다 |
| 감정 0개 이상 | reviews와 emotion_tags 사이에 review_emotions를 두고 두 FK로 복합 PK를 만든다 | JSON 배열보다 참조 무결성과 중복 방지를 명시하기 쉽다 |
| 타임라인과 캘린더 | reviews를 경험 날짜로 정렬하거나 그룹화한다 | 화면별 복사본을 두면 수정 시 동기화가 필요하다 |
| 개인 기록과 링크 공유 | 소유자 FK, 공개 범위, 고유 공유값을 분리한다 | 링크 하나인 MVP에는 별도 링크 테이블이 필요하지 않다. 여러 링크나 만료 이력 요구가 생기면 재검토한다 |
| 회원별 여러 세션 | users 1:N refresh_sessions로 분리한다 | 회원 행에 토큰 하나를 두면 세션별 철회를 표현하기 어렵다 |

예를 들어 Mock 리뷰 1의 음식은 category_id 1이고, 행복과 뿌듯은 연결 키 (1, 1), (1, 2)로 표현한다. 리뷰 4에는 연결 행이 없다. 감정과 내부 조인만 하면 리뷰 4가 사라지므로 목록은 리뷰를 기준으로 조회한 뒤 감정을 조립한다. 이 예시는 저장 결과가 아니다.

## 프론트엔드 7개 파일 대조

경로 기준은 frontend/src다. 아래는 구현 예정인 변환 계약이다.

| 소스 | API → DB 또는 응답 조립 | 확인 결과 |
|---|---|---|
| [types/user.ts](../frontend/src/types/user.ts) | id, email, nickname 그대로, createdAt → users.created_at | password_hash는 노출하지 않는다. updated_at은 현재 User에 없다 |
| [types/category.ts](../frontend/src/types/category.ts) | categoryId → reviews.category_id → categories.id | 응답 category는 Category의 id, name이다 |
| [types/emotion.ts](../frontend/src/types/emotion.ts) | emotionIds → review_emotions.emotion_id → emotion_tags.id | 응답 emotions는 Emotion 배열이다. 연결이 없으면 []다 |
| [types/review.ts](../frontend/src/types/review.ts) | id, title, content, rating, visibility 그대로. experiencedDate → experienced_date, experiencedTime → experienced_time, shareSlug → share_slug, createdAt → created_at, updatedAt → updated_at | content, experiencedTime, shareSlug의 NULL 허용이 일치한다. user_id는 서버가 인증 정보로 정한다 |
| [types/api.ts](../frontend/src/types/api.ts) | 단건 ApiResponse<Review>, 목록 ApiResponse<PageResponse<Review>> | data 안에 단건 또는 items, page, size, totalElements, totalPages를 구성한다. 페이지 정보는 테이블 열이 아니다 |
| [data/mockReviews.ts](../frontend/src/data/mockReviews.ts) | 7건에서 음식 1, 활동 2, 문화 4 및 행복 1, 뿌듯 2, 평온 3, 피곤 4 확인 | ID와 이름은 seed 계획과 일치한다. 공개 예시 sample-2, sample-6, sample-7은 36자 형식이 아니므로 그대로 저장하지 않는다 |
| [utils/review.ts](../frontend/src/utils/review.ts) | sortReviewsByDate는 experienced_date DESC, experienced_time DESC, id DESC 순이다 | 같은 날짜의 NULL 시간은 마지막이다. groupReviewsByDate도 등록일 대신 경험일을 사용한다 |

### 쓰기 계약

- CreateReviewRequest는 content와 experiencedTime 생략 시 NULL로 매핑한다. createReviewPayload의 공개 기본값은 DB와 같은 PRIVATE다.
- UpdateReviewRequest의 PUT 필수 8개 필드는 title, content, rating, categoryId, emotionIds, experiencedDate, experiencedTime, visibility다. 본문·시간이 없으면 null, 감정이 없으면 []를 보낸다. 공개 범위를 생략하거나 작성 기본값을 덮어쓰지 않는다.
- 서버는 소유권, 카테고리와 감정 존재 여부를 확인하고 리뷰와 감정 연결 집합을 한 트랜잭션에서 반영한다. 공개 상태 전환과 공유값 발급·제거도 함께 처리한다. 공유값과 서버 시각은 클라이언트 수정 대상이 아니다.
- Rating과 isRating은 1~5 정수, Visibility는 PRIVATE 또는 PUBLIC으로 설계와 일치한다. 타입만으로 제목 1~50자, 본문 최대 1000자, 공개와 공유값의 조합은 보장되지 않는다.
- filterReviews처럼 조건 간 AND, 감정 간 OR를 적용한다. 빈 선택은 필터를 생략한다. 감정 조건은 존재 여부로 판정해 복수 일치 시 중복을 막는다. 소유자 제한은 별도로 적용한다.

### 경계에서 남은 결정

| 쟁점 | 위험과 권장안 |
|---|---|
| BIGINT와 number | signed BIGINT 최댓값 9,223,372,036,854,775,807은 JS 안전 정수 최댓값 9,007,199,254,740,991을 넘는다. 현재 number 유지 시 안전 범위를 강제한다. 전체 범위 지원 시 API ID를 문자열로 전환하고 ID 차감 정렬도 함께 변경한다 |
| TIME과 문자열 | MySQL TIME은 음수나 24시간 이상도 표현한다. 시각만 허용하고 HH:mm 입력을 HH:mm:00으로 저장해 HH:mm으로 반환하는 안을 제안한다. NULL과 00:00을 구분한다 |
| DATETIME(6)과 오프셋 | Mock의 +09:00 오프셋은 컬럼에 보존되지 않는다. 서버 시각은 UTC 저장 및 오프셋 포함 응답을 제안한다. 경험 날짜와 시간은 현지 기록으로 유지한다 |
| 공유 링크 | CHAR(36)만으로 유효한 UUID인지 판정할 수 없다. 형식·재발급 정책과 공개 조회 응답 필드를 확정해야 한다 |

시간 범위는 [MySQL TIME 설명](https://dev.mysql.com/doc/refman/8.0/en/time.html)을 참고했다.

## 단계 구분

MVP의 6개 테이블과 관계, 전체 수정 계약, 작성 기본 비공개, 태그 중복 금지, 회원 삭제 제한은 설계 기준이다. 신규 seed 번호, 이메일 비교 정책, 시간 변환, ID 전송 방식, 탈퇴 처리 절차는 후속 결정 사항이다. WEEK 02에서 DDL과 seed를 적용하고 실행 계획을 확인한다. 인증과 공유 API는 이후 서비스 구현 단계에서 검증한다.
