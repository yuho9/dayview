# Backend WEEK 06 · 가입과 리뷰 CRUD

[로컬 실행과 최소 권한](../backend/README.md) · [검색과 집계](backend-week05.md)

## 회원가입

POST /api/v1/auth/signup은 JSON으로 email, nickname, password를 받는다. SignUpRequest는 비밀번호를 쓰기 전용으로 취급하고 문자열 변환에서 요청 내용을 숨긴다. 201 응답의 data는 UserResponse로 변환하며 id, email, nickname, createdAt(UTC)만 담는다. 가입 후에도 리뷰의 소유자는 개발용 회원 1이다.

- AuthService가 가입과 두 중복 확인 요청에 같은 정책을 적용한다. 이메일 양끝 공백 제거 후 도메인만 소문자로 바꾸고 형식과 최대 254자 제한을 확인한다. 닉네임은 양끝 공백 제거 후 1~30 코드 포인트이며 제어 문자를 거부한다. 최종 중복 비교는 기존 MySQL UNIQUE 규칙을 따른다.
- 이번 워크북의 가입 규칙은 영문 대문자, 소문자, 숫자, ASCII 문장 부호를 각각 하나 이상 포함하는 8자 이상이다. 공백은 특수문자로 세지 않는다. 제어 문자와 잘못된 UTF-8 입력을 거부한다. UTF-8 인코딩 결과가 72바이트를 넘으면 400을 반환한다. 공백 제거·정규화·절단을 하지 않고 BCryptPasswordEncoder가 만든 해시만 저장한다.
- 사전 조회와 INSERT 사이의 경쟁을 고려해 saveAndFlush로 DB 제약을 확인한다. 회원 INSERT에서 MySQL 1062, SQLState 23000 및 email 또는 nickname 키가 확인되는 경우만 대응하는 409로 변환한다. 기존 SQL의 자동 키 이름에 의존하므로 인덱스 이름을 바꾸면 매핑과 통합 테스트를 함께 검토한다.
- dev 단독 프로필, 127.0.0.1, dayview_app과 dayview DB 제한을 유지한다. 기존 3306에서는 사용자가 Workbench에서 README에 명시한 누락 권한만 추가한다. 계정에 password_hash 조회 권한은 필요 없다.

## 리뷰 전체 수정과 삭제

PUT /api/v1/reviews/{id}는 UpdateReviewRequest의 모든 필드를 받는다. 기존 POST에서 생략 가능한 필드도 PUT에서는 키가 있어야 한다.

| 필드 | 조건 |
| --- | --- |
| title | 공백뿐인 값 금지, 최대 50자 |
| content | 최대 1000자 또는 null |
| rating | 정수 1~5 |
| categoryId | 존재하는 카테고리의 양의 ID |
| emotionIds | 중복 없는 감정 ID 배열. 모두 제거할 때는 빈 배열 |
| experiencedDate | 실제 달력에 존재하는 YYYY-MM-DD |
| experiencedTime | HH:mm 또는 null |
| visibility | PRIVATE 명시 |

기존 공개 리뷰를 PUT으로 바꾸거나 공개 전환을 요청하면 400을 반환한다. 소유자나 공유 식별자 등 추가 속성은 거부한다. 회원 1과 리뷰 ID로 행 잠금을 획득해 같은 리뷰의 수정과 삭제를 직렬화한다. 관리 상태 엔티티의 변경 감지와 기존 감정 연결 삭제·재등록을 한 트랜잭션으로 묶는다. 성공 시 200과 상세 조회와 같은 data를 반환한다.

DELETE /api/v1/reviews/{id}는 소유자의 리뷰를 삭제한다. FK의 ON DELETE CASCADE로 해당 감정 연결만 제거하고 카테고리와 감정 마스터를 유지한다. 204에는 본문이 없다. 없는 리뷰와 다른 회원의 리뷰는 동일하게 404를 반환한다.

## 오류 계약

ApiExceptionHandler는 error 아래 code, message, fields를 반환한다. fields는 필드 이름을 안내 문구에 연결한 객체다. 특정 필드와 관련 없는 경우 빈 객체를 사용한다. 비밀번호, 거부된 입력값, 예외 원문, SQL, 스택 트레이스를 응답에 담지 않는다.

| 상태 | 코드 |
| --- | --- |
| 400 | INVALID_INPUT |
| 404 | REVIEW_NOT_FOUND |
| 409 | DUPLICATE_EMAIL 또는 DUPLICATE_NICKNAME |
| 500 | INTERNAL_SERVER_ERROR |

## 검증

3306은 TCP 접속만 확인했다. 전용 계정 환경변수가 없어 로그인 및 쓰기 검증은 진행하지 않았다. 별도 루프백 MySQL 8.0.46에 기존 SQL을 적용해 테스트했다. 기존 DB와 저장소의 스키마 파일은 변경하지 않았다.

- Gradle Wrapper의 오프라인 build에서 32개 테스트가 통과했다. SignupTest는 저장소에 전달된 엔티티의 해시로 BCrypt matches를 확인했다. DB에서 해시를 다시 조회하지 않았다. SignupConflictTest는 사전 확인만 사용 가능으로 고정하고 실제 MySQL UNIQUE 위반 두 종류를 확인했다. 무관한 DB 예외는 내부 진단 정보 없이 500으로 처리되는지 MVC에서 검사했다.
- ReviewTransactionTest는 리뷰와 감정 변경을 flush한 뒤 복합 PK를 중복 삽입해 전체 롤백을 확인했다. 초기 테스트에서 임의 예외가 Spring에 의해 변환돼 실제 PK 충돌로 실패 조건을 변경했다.
- 실제 Spring Boot JAR에 임시 검증 스크립트로 HTTP 요청 66건을 보냈다. 생성된 회원의 정규화된 이메일과 닉네임을 DB에서 확인했다. 응답에서 비밀번호와 BCrypt 해시를 검사했다. 72바이트 가입은 성공했고 초과 요청은 거부했다.
- 같은 이메일과 같은 닉네임으로 각각 4건의 가입을 동시에 요청했다. 두 그룹 모두 201 한 건과 해당 409 세 건으로 처리됐다.
- 리뷰 생성, 조회, 8개 필드 각각 누락, 잘못된 별점·감정·날짜·시간, 타인 PUT·DELETE, 공개 전환 차단, 감정 일부 교체·전체 제거·재등록, 삭제 204와 이후 404를 확인했다. 수정한 데이터의 검색·통계·달력 값을 검증하고 삭제 후 원래 결과와 대조했다.
- 기존 샘플과 마스터, 컬럼 메타데이터를 확인했다. 검증용 회원은 격리 인스턴스 안에서만 생성했다.
- 로그인·JWT·가입 화면과 프론트엔드 Mutation은 후속 범위다.
