# DAYVIEW Backend WEEK 04 · JDBC에서 JPA와 DTO로

## 비교 대상과 실행 경계

[WEEK 03 JDBC 원본](../backend/examples/week03-jdbc/)은 소스, 테스트, Gradle 설정, 기존 안내서의 복사본이다. 백엔드의 기본 Gradle 소스 경로와 멀티 프로젝트 설정에 포함하지 않았다. 실제 애플리케이션은 [backend/src/main](../backend/src/main/)만 사용한다. 두 서버를 동시에 띄운 것은 계약 비교용 임시 실행뿐이다.

Java 21, Spring Boot 3.5.16, Gradle 8.14.4와 Connector/J를 유지했다. data-jpa와 validation 스타터를 사용한다. [설정](../backend/src/main/resources/application.yml)에서 ddl-auto는 validate, open-in-view는 false, SQL 초기화는 never다. 애플리케이션이 기존 [WEEK 02 스키마](../database/01_schema.sql)를 변경하지 않는다. validate가 모든 CHECK, 인덱스와 삭제 규칙까지 대조하는 것은 아니므로 DDL이 기준이다.

## 구현 비교

| 관심사 | WEEK 03 | WEEK 04 |
|---|---|---|
| 요청 검증 | Map 필드 이름과 값 직접 검사 | CreateReviewRequest와 @Valid, Jackson 타입 변환 제한, 서비스 정책 검사 |
| 응답 | ResultSet을 중첩 Map으로 변환 | ApiResponse, PageResponse, NamedResponse, ReviewResponse로 변환 |
| 조회 | JdbcTemplate, 바인딩, 행 매핑 | JpaRepository, EntityGraph, Hibernate HQL과 JPQL 프로젝션 |
| 등록 | GeneratedKeyHolder로 ID 획득 | IDENTITY로 부모 저장 후 생성 ID 사용 |
| 감정 연결 | JDBC 배치 삽입 | ReviewEmotion을 EntityManager.persist로 등록해 새 복합 키의 merge 조회 방지 |
| 트랜잭션 | 서비스가 부모와 연결을 함께 저장 | 서비스의 기본 읽기 전용 트랜잭션 안에서 DTO 생성, create에서 쓰기 트랜잭션으로 재정의 |

### 연관관계

- users, categories, emotion_tags, reviews는 각각 User, Category, EmotionTag, Review로 매핑한다. Review에서 회원과 카테고리를 지연 로딩하는 단방향 다대일로 참조한다.
- review_emotions는 ReviewEmotionId의 review_id와 emotion_id를 @EmbeddedId로 묶는다. ReviewEmotion의 두 @MapsId가 동일한 열을 FK로 사용한다. 두 ID를 기준으로 동등성과 해시를 계산한다. 역방향 컬렉션과 CascadeType.ALL은 사용하지 않는다.
- 리뷰 삭제 시 연결 삭제와 마스터 삭제 제한은 기존 MySQL FK에 맡긴다. 삭제 API는 없다. 인증이 없으므로 refresh_sessions는 매핑 및 Hibernate 검증 대상에서 제외했다.
- 회원 1은 서버가 고정한다. UserRepository.getReferenceById로 소유자 참조만 생성한다. 사용자 헤더를 무시하고 본문의 userId, shareSlug 등 미등록 속성은 400으로 거절한다. 실제 로그인이나 권한 인증은 없다.

### 입력과 반환

- 제목은 필수이며 공백으로만 구성할 수 없다. 제목 50자, 본문 1000자의 길이는 JDBC와 동일하게 유니코드 코드 포인트로 센다. 1~5 정수와 양의 ID를 검증하고 문자열 숫자 및 실수의 정수 변환을 막는다.
- 서비스가 중복 감정, 존재하지 않는 마스터, 유효하지 않은 날짜와 시각을 거절한다. 경험 날짜는 YYYY-MM-DD, 시각은 HH:mm이다. 본문과 시각은 null 허용, 감정은 빈 배열 허용이다. 공개 범위는 생략 또는 PRIVATE만 허용한다.
- GET /api/v1/categories 및 /emotions는 data에 id와 name 배열을 넣는다. GET /api/v1/reviews는 data에 items, page, size, totalElements, totalPages를 반환한다. page 기본 0, size 기본 6, 허용 범위 1~100이며 categoryId는 선택이다.
- GET /api/v1/reviews/{id}와 POST /api/v1/reviews는 data에 단일 리뷰를 반환한다. category 객체와 emotions 배열을 포함하며 회원과 비밀번호 정보는 노출하지 않는다. 시각은 UTC 기준 ISO 문자열, 경험 날짜와 시간은 현지 기록을 유지한다. 생성 성공은 201과 Location, 유효하지 않은 입력은 400, 없는 리뷰와 타인 소유 리뷰는 동일하게 404다.

## 조회 횟수와 중복 방지

[ReviewRepository](../backend/src/main/java/com/dayview/review/ReviewRepository.java)는 회원별 건수를 세고 경험 날짜, 시간, ID 내림차순으로 DB 페이지를 읽는다. 카테고리만 EntityGraph로 함께 로드한다. [ReviewEmotionRepository](../backend/src/main/java/com/dayview/review/ReviewEmotionRepository.java)는 소유자와 해당 페이지 ID 목록을 조건으로 감정의 ID와 이름을 한 번에 조회한다. 결과를 리뷰 ID로 묶고 태그가 없는 경우 빈 배열을 조립한다. 컬렉션 fetch join에 페이지 제한을 걸면 실패하도록 Hibernate 설정도 적용했다.

[통합 테스트](../backend/src/test/java/com/dayview/review/ReviewTransactionTest.java)에서 각 호출 전에 Hibernate 통계를 비우고 getPrepareStatementCount를 확인했다. 각각 독립된 서비스 트랜잭션이며 서버 기동 SQL은 제외했다.

| 입력 | 결과 | 준비된 SQL 횟수 |
|---|---|---:|
| 첫 페이지 size=1 | 1건 | 3 |
| 첫 페이지 size=6 | 6건 | 3 |
| 첫 페이지 size=100 | 7건 | 3 |
| categoryId=2, size=6 | 4건 | 3 |
| 상세 ID 1 | 감정 2개 | 2 |

위 조건에서 N+1은 관찰되지 않았다. 첫 페이지 ID는 6, 2, 1, 4, 3, 5이고 다음 페이지는 7이다. 감정이 두 개여도 목록에 한 번만 나타난다. 결과가 없는 페이지는 count 후 바로 반환하도록 구현했다.

## 실행 검증

이전 임시 DB가 정리되어 동일한 MySQL 8.0.46과 WEEK 02 SQL 3개로 격리 환경을 다시 만들었다. TLS를 요구하고 전용 계정으로 연결했다. 기존 3306 서버의 전용 환경변수는 없어 접속하지 않았다.

1. WEEK 03 권한만 사용하면 Hibernate 검증이 missing table [users]로 실패했다. 격리 계정에 users 테이블의 REFERENCES만 추가하여 메타데이터를 보이게 했다. 이후 파생 쿼리의 users 조인에서 SELECT가 거부됐다. 회원 데이터 조회 권한을 추가하지 않고 Hibernate의 fk(r.user)로 리뷰 FK를 직접 비교했다. 이 표현식은 Hibernate 의존적이다. 실제 계정 설정은 [실행 안내](../backend/README.md)를 따른다.
2. Gradle Wrapper build를 다시 실행해 MVC·서비스 22개, MySQL 통합 3개가 모두 통과했다. 기존 16개 잘못된 입력, 페이지 경계, 생성 ID와 소유자, 연결 중복 롤백 검증을 유지했다. 기본 빌드에서는 격리 환경 조건을 만족하지 않으면 통합 3개가 생략된다.
3. 저장 테스트는 실제 부모와 연결 두 건을 flush한 후 동일 복합 키를 한 번 더 삽입했다. 예외 이후 두 테이블 건수가 원래 값과 같았다. 생성 ID 테스트는 별도 테스트 트랜잭션에서 롤백했다.
4. 동일한 격리 DB에서 원본 JDBC JAR과 JPA JAR을 서로 다른 루프백 포트로 기동했다. 외부 임시 curl 검사로 28가지 요청을 각각 실행했다. 상태 코드와 JSON 구조·값이 일치했다. 새로 생성된 ID와 생성·수정 시각은 유효성 확인 후 비교에서 정규화했고 오류 응답 timestamp는 제외했다. POST Location도 확인했다. 비교용 스크립트는 저장소에 포함하지 않았다.
5. 비교 항목은 마스터 2종, 목록과 2페이지, 카테고리 필터, 상세, 타인 ID 8, 없는 ID 999, 위조 사용자 헤더·본문, 누락된 마스터, 공개 요청, 중복 태그, 시간과 날짜, 자료형, 이모지 50·51자, 선택 필드 null 및 빈 감정 배열을 포함했다. prod, dev와 prod 혼합, 외부 바인딩 기동 차단도 확인했다.
6. 임시 DB에서 검증 전후 기존 리뷰 ID 1~8, 연결, 카테고리, 감정, 계정에 보이는 컬럼 메타데이터를 비교해 일치했다. users의 실제 행과 refresh_sessions는 읽지 않았다. HTTP 등록분은 격리 인스턴스에만 생성했다. 기존 개발 DB의 데이터나 실행 계획은 이 결과로 판단할 수 없다.
