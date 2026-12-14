# DAYVIEW 데이터 사전

[관계도](erd.md) · [삭제 정책과 인덱스](README.md)

NULL 열의 ‘예’는 NULL 저장을 허용한다. 기본값 ‘없음’은 명시한 기본값이 없다는 뜻이다. AUTO_INCREMENT는 ID 생성 방식이다. 시각은 애플리케이션에서 지정하는 안으로 작성했다. UK는 단일 열 UNIQUE다.

## users

| 컬럼 | 타입 | NULL | 기본값 | 제약 | 역할 |
|---|---|---|---|---|---|
| id | BIGINT | 아니요 | AUTO_INCREMENT | PK | 식별자 |
| email | VARCHAR(254) | 아니요 | 없음 | UNIQUE | 정규화한 이메일 |
| password_hash | VARCHAR(255) | 아니요 | 없음 | - | 비밀번호 해시만 저장 |
| nickname | VARCHAR(30) | 아니요 | 없음 | UNIQUE | 닉네임 |
| created_at | DATETIME(6) | 아니요 | 없음 | - | 생성시각 |
| updated_at | DATETIME(6) | 아니요 | 없음 | - | 최종수정시각 |

## categories

| 컬럼 | 타입 | NULL | 기본값 | 제약 | 역할 |
|---|---|---|---|---|---|
| id | BIGINT | 아니요 | AUTO_INCREMENT | PK | 식별자 |
| name | VARCHAR(30) | 아니요 | 없음 | UNIQUE | 표시명 |

## emotion_tags

| 컬럼 | 타입 | NULL | 기본값 | 제약 | 역할 |
|---|---|---|---|---|---|
| id | BIGINT | 아니요 | AUTO_INCREMENT | PK | 식별자 |
| name | VARCHAR(30) | 아니요 | 없음 | UNIQUE | 표시명 |

## reviews

| 컬럼 | 타입 | NULL | 기본값 | 제약 | 역할 |
|---|---|---|---|---|---|
| id | BIGINT | 아니요 | AUTO_INCREMENT | PK | 식별자 |
| user_id | BIGINT | 아니요 | 없음 | FK→users.id | 소유회원 |
| category_id | BIGINT | 아니요 | 없음 | FK→categories.id | 단일 카테고리 |
| title | VARCHAR(50) | 아니요 | 없음 | CHECK | 앞뒤 공백 제거 후 1~50자 |
| content | VARCHAR(1000) | 예 | NULL | - | 본문 최대 1000자 |
| rating | TINYINT | 아니요 | 없음 | CHECK | 1~5 정수 |
| experienced_date | DATE | 아니요 | 없음 | - | 경험한 현지 날짜 |
| experienced_time | TIME | 예 | NULL | CHECK | 현지 시각(분 단위 제안) |
| visibility | VARCHAR(10) | 아니요 | 'PRIVATE' | CHECK | PRIVATE 또는 PUBLIC |
| share_slug | CHAR(36) | 예 | NULL | UNIQUE + CHECK | 공유 식별값, 공개 상태와 연동 |
| created_at | DATETIME(6) | 아니요 | 없음 | - | 생성시각 |
| updated_at | DATETIME(6) | 아니요 | 없음 | - | 최종수정시각 |

## review_emotions

| 컬럼 | 타입 | NULL | 기본값 | 제약 | 역할 |
|---|---|---|---|---|---|
| review_id | BIGINT | 아니요 | 없음 | PK + FK→reviews.id | 연결된 리뷰 |
| emotion_id | BIGINT | 아니요 | 없음 | PK + FK→emotion_tags.id | 선택한 감정 |

## refresh_sessions

| 컬럼 | 타입 | NULL | 기본값 | 제약 | 역할 |
|---|---|---|---|---|---|
| id | BIGINT | 아니요 | AUTO_INCREMENT | PK | 식별자 |
| user_id | BIGINT | 아니요 | 없음 | FK→users.id | 소유회원 |
| token_hash | CHAR(64) | 아니요 | 없음 | UNIQUE | 갱신 토큰 해시의 64자리 16진 표현 |
| expires_at | DATETIME(6) | 아니요 | 없음 | - | 만료 시각 |
| revoked_at | DATETIME(6) | 예 | NULL | - | 철회 시각, 미철회 시 NULL |
| created_at | DATETIME(6) | 아니요 | 없음 | - | 생성시각 |

## 여러 열에 걸친 규칙

- review_emotions의 PK는 (review_id, emotion_id) 하나다. 동일 리뷰에 동일 감정을 두 번 연결할 수 없다.
- reviews의 CHECK는 제목의 TRIM 후 문자 수 1~50, 별점 범위 1~5, 공개 값 두 종류를 검사한다. 대소문자를 정확히 구별하는 비교를 사용한다. 서비스에서도 공백뿐인 제목과 소수 별점을 저장 전에 거부한다.
- 공개 상태와 공유값의 조합은 (PRIVATE이고 NULL) 또는 (PUBLIC이고 NOT NULL이며 문자 수 36)만 허용한다. NULL 판정을 명시해 CHECK 결과가 UNKNOWN이 되는 허점을 피한다. 길이만으로 형식이 보장되지 않으므로 서비스에서 UUID 형식 검증을 제안한다.
- 경험 시간은 NULL 또는 00:00:00~23:59:00 사이에서 초가 0인 시각만 허용하는 CHECK를 제안한다. 자정은 유효하다.
- FK 삭제 규칙은 reviews → review_emotions만 CASCADE이고 나머지는 RESTRICT다. PK 갱신은 제한한다.
