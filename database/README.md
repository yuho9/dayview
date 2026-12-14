# DAYVIEW 데이터베이스 설계

Backend WEEK 01의 설계안이다. 아직 스키마와 초기 데이터를 생성하지 않았다. [ERD](erd.md) · [데이터 사전](data-dictionary.md) · [요구사항과 프론트엔드 대조](../docs/backend-week01.md)

## 저장 단위와 무결성

MySQL 8.0.46과 InnoDB를 목표로 한다. 회원과 리뷰, 공통 분류 사이의 참조를 FK로 유지하고, 리뷰와 태그 연결 변경을 한 트랜잭션으로 묶을 수 있다. 한글과 이모지를 위해 utf8mb4를 제안한다.

- users 한 행은 한 회원이다. 이메일은 양끝 공백을 제거하고 도메인을 소문자로 바꾼 뒤 가입·로그인에 같은 기준을 적용한다. 로컬 부분의 대소문자 처리와 UNIQUE 비교 규칙은 함께 확정한다. 비밀번호 원문은 저장하지 않는다.
- reviews 한 행은 한 순간이다. 회원과 categories의 카테고리를 각각 하나 참조한다. 회원과 날짜 쌍에는 UNIQUE를 두지 않는다. 경험 날짜는 캘린더와 타임라인의 기준이며 created_at은 실제 등록 시각이다.
- emotion_tags는 재사용하는 감정 사전이다. review_emotions 한 행은 한 리뷰와 한 감정의 연결이다. 감정 없는 리뷰도 목록에 포함한다.
- refresh_sessions는 회원별 갱신 세션을 여러 개 허용한다. 원문 대신 해시만 저장하고 만료와 철회를 구분한다. 인증 구현은 이후 단계다.

## 접근과 삭제

개인 조회·수정·삭제는 서버에서 인증 회원과 리뷰 소유자를 대조한다. 별도 공유 조회에는 PUBLIC과 요청한 share_slug가 모두 일치해야 한다. 기본값은 PRIVATE이고 공유값은 NULL이다. 공개 전환 시 식별값 발급과 상태 변경을 서비스 트랜잭션 안에서 같은 행에 한 번에 반영한다. 비공개 전환 역시 상태 변경과 공유값 제거를 함께 수행한다. 재공개 시 새 값을 발급하는 안을 제안한다.

| 부모 삭제 | 참조하는 자식 | 정책 | 이유 |
|---|---|---|---|
| users | reviews | RESTRICT | 소유 기록 보호 |
| users | refresh_sessions | RESTRICT | 탈퇴 처리 순서 미확정 |
| categories | reviews | RESTRICT | 분류 유실 방지 |
| reviews | review_emotions | CASCADE | 해당 연결만 제거하고 감정과 다른 리뷰 유지 |
| emotion_tags | review_emotions | RESTRICT | 사용 중인 태그 보호 |

참조가 없는 회원은 FK만으로 삭제를 막을 수 없다. 탈퇴 정책 확정 전에는 서비스에서도 회원 삭제를 허용하지 않는다.

## 정규화

1. 제1정규형에서는 태그 목록을 한 칸에 이어 쓰지 않고 연결마다 한 행을 둔다.
2. 제2정규형에서는 복합키의 일부인 emotion_id만으로 정해지는 이름을 연결 테이블에 넣지 않는다. 연결 테이블에는 키 두 열만 남는다.
3. 제3정규형에서는 리뷰에 회원 이메일과 카테고리명을 중복 저장하지 않는다. 이름 변경 시 해당 마스터 한 행만 수정한다. 과거 표시명까지 보존해야 한다면 별도 이력 정책이 필요하다.

## 인덱스 계획

| 테이블 | 키 순서 | 조회와 중복 검토 |
|---|---|---|
| reviews | (user_id, experienced_date, experienced_time, id) | 회원별 날짜 범위와 최신순 조회. user_id FK 지원. 동일 방향 역순 스캔 여부는 추후 검증 |
| reviews | (user_id, category_id, experienced_date) | 회원과 카테고리 동등 조건 후 날짜 범위. 첫 인덱스와 두 번째 열이 달라 용도가 다름 |
| reviews | (category_id) | 두 번째 복합키의 중간 열만으로는 FK를 지원하지 못한다. 별도 선두 키가 없으면 InnoDB 자동 생성분을 사용 |
| reviews | (share_slug) UNIQUE | 공유 링크 단건 조회. 일반 인덱스 추가 불필요. 여러 PRIVATE 행의 NULL 허용 |
| review_emotions | (review_id, emotion_id) PK | 리뷰별 감정 조회와 review_id FK 지원 |
| review_emotions | (emotion_id, review_id) | 감정에서 리뷰로 역조회. emotion_id FK 지원 |
| refresh_sessions | (user_id) | 회원별 세션 조회와 FK 지원. 자동 생성분과 하나만 유지 |

PK 및 이메일·닉네임·마스터 이름·토큰 해시의 UNIQUE가 제공하는 인덱스는 반복 선언하지 않는다. user_id 단독 키를 reviews에 추가하지 않는다. InnoDB 보조 인덱스에 PK가 포함되므로 날짜 키 끝의 id와 역조회 키 끝의 review_id는 정렬 및 조회 의도를 나타낸다. 짧은 버전과 긴 버전을 동시에 만들지 않는다. FK 생성 전 지원 인덱스를 먼저 정의하고 실제 생성 목록을 대조한다.

근거는 MySQL 8.0의 [FK 인덱스 규칙](https://dev.mysql.com/doc/refman/8.0/en/create-table-foreign-keys.html), [복합 인덱스](https://dev.mysql.com/doc/refman/8.0/en/multiple-column-indexes.html), [UNIQUE와 NULL](https://dev.mysql.com/doc/refman/8.0/en/create-index.html)이다.

## 초기 데이터 계획

Mock에서 사용된 ID는 고정하고 빈 번호에 후보를 배정했다. 표의 ‘제안’은 실제 등록 전에 확정한다.

| ID | categories | 근거 | emotion_tags | 근거 |
|---:|---|---|---|---|
| 1 | 음식 | Mock | 행복 | Mock |
| 2 | 활동 | Mock | 뿌듯 | Mock |
| 3 | 장소 | 제안 | 평온 | Mock |
| 4 | 문화 | Mock | 피곤 | Mock |
| 5 | 물건 | 제안 | 편안 | 제안 |
| 6 | 사람 | 제안 | 설렘 | 제안 |
| 7 | 순간 | 제안 | 즐거움 | 제안 |
| 8 | 감정 | 제안 | 슬픔 | 제안 |
| 9 | 기타 | 제안 | 짜증 | 제안 |
| 10 | — | — | 불안 | 제안 |

## WEEK 02 검증 계획

- 테이블 생성 후 실제 PK·FK·UNIQUE·CHECK와 인덱스 목록을 대조한다. 마스터에 명시적 ID를 부여한 뒤 중복과 다음 자동 번호를 점검한다.
- 제목 경계값, 본문 길이, 별점 0·6, 잘못된 공개값, 중복 공유값, 여러 비공개 행, 중복 태그 연결과 삭제 정책을 검증한다.
- 같은 날짜에 시간 누락·자정·동률 사례를 넣어 최신순을 대조한다. 대표 데이터로 EXPLAIN을 확인하고 감정 필터에서 리뷰 수가 중복 집계되지 않는지 확인한다.

## 사진 저장 확장

초기 6개 테이블 이후의 별도 선택적 변경은 [05_review_images.sql](05_review_images.sql)과 [격리 시연 및 배포 전 검토](../docs/ui-renewal.md)를 참고한다. 자동 실행하지 않는다.
