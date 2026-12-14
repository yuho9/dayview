# Backend WEEK 09 — API 계약과 회귀 검사

## 명세와 도구

OpenAPI는 메서드, 경로, 입력, 응답과 보안 조건을 표현하는 명세다. Swagger UI는 이 명세를 읽어 사람이 탐색하고 요청을 보내는 화면이다. Spring Boot 3.5.16에서 [springdoc](https://springdoc.org/)의 springdoc-openapi-starter-webmvc-ui 2.8.17을 사용했다. API 버전은 v1, 문서 형식은 OpenAPI 3.0이다.

- 개발용 [Swagger UI](http://127.0.0.1:8080/swagger-ui/index.html)와 [JSON](http://127.0.0.1:8080/v3/api-docs)은 기본 포트 기준이다.
- application.yml은 기본 비활성이고 dev가 켜지고 prod가 꺼진 조건에서만 활성화한다. SecurityConfig는 개발 중 문서 GET만 예외로 둔다. 데이터 API 접근 조건은 유지한다.
- OpenApiConfig가 실제 Controller의 경로, 메서드, DTO를 기반으로 기능별 태그, 설명, 인증 조건, 입력 제약, 안전한 예시와 실패 응답을 보완한다. @ParameterObject로 검색 필터를 펼쳤고 프레임워크가 주입하는 CSRF 객체는 숨겼다. 새 API가 설명 없이 추가되면 명세 생성과 계약 테스트에서 드러난다.

| 태그 | 작업 수 | /api/v1 아래 경로 |
| --- | ---: | --- |
| Authentication | 7 | GET /auth/check-email, /auth/check-nickname, /auth/csrf 및 POST /auth/signup, /auth/login, /auth/refresh, /auth/logout |
| Users | 2 | GET·PATCH /users/me |
| Reviews | 7 | GET·POST /reviews, GET·PUT·DELETE /reviews/{id}, GET /reviews/summary, /reviews/calendar |
| Catalog | 2 | GET /categories, /emotions |
| Public Share | 1 | GET /public/reviews/{slug} |

성공은 data 래퍼를 사용한다. 회원가입과 리뷰 생성은 201, 삭제와 로그아웃은 204로 본문이 없다. 실패는 error.code, message, fields로 전달한다. 400 INVALID_INPUT, 401 UNAUTHORIZED, 403 FORBIDDEN, 404 REVIEW_NOT_FOUND, 409 DUPLICATE_EMAIL 또는 DUPLICATE_NICKNAME, 500 INTERNAL_SERVER_ERROR를 구분한다. [세부 계약](../backend/README.md)과 생성 JSON을 함께 참고한다.

## 인증 사용법

1. 중복 확인, CSRF 발급, 회원가입, 공개 링크 조회는 Bearer 없이 사용한다. Swagger의 GET 실행은 실제 요청이므로 중복 확인에도 가상 주소와 닉네임을 사용한다.
2. 개발 Origin은 http://127.0.0.1:5173 과 http://localhost:5173 이다. 이 주소의 Vite 화면에서 로그인한다. 쿠키 요청은 credentials를 포함하고 GET /auth/csrf가 설정하는 HttpOnly XSRF-TOKEN과 data.csrfToken을 담은 X-XSRF-TOKEN 헤더를 함께 보낸다.
3. 로그인 성공 시 Bearer Access Token은 기본 15분, dayview_refresh는 7일이다. Refresh 쿠키는 HttpOnly, SameSite=Strict, Path=/api/v1/auth이며 운영에서는 Secure를 추가한다. 재발급은 기존 쿠키를 폐기하고 교체한다. 로그아웃은 쿠키가 없어도 멱등적으로 처리하지만 Origin과 CSRF 검사는 유지한다. 이미 발급한 Access Token은 만료 전까지 유효할 수 있다.
4. Swagger의 Authorize에서 BearerJWT에 격리 테스트용 Access Token 값만 지정한다. GET /users/me를 Try it out으로 확인하고 승인 상태를 해제한다. UI 주소는 허용된 프론트 Origin과 다르므로 실행 버튼은 GET에만 둔다. UI가 로그인이나 재발급을 대신하지 않는다. persistAuthorization은 false다. 화면과 네트워크 기록에 값이 보일 수 있어 공유하거나 캡처하지 않는다.

## 반복 실행과 격리

Windows, Java 21, Node 24, MySQL 8.0.46의 mysqld와 mysql이 PATH에 필요하다. 저장소 루트에서 다음 명령으로 실행한다.

```powershell
node backend/scripts/verify.mjs
```

검증 스크립트가 매번 임시 디렉터리와 루프백 고포트를 만들고 초기화한 전용 MySQL에만 01_schema, 02_seed, 03_sample_data와 만료 세션 예시를 넣는다. 초기 계정 설정 파일은 인스턴스가 준비되면 삭제한다. 실행용 계정과 서명 키를 난수로 생성한다. DB 버전·포트와 기본 리뷰 수를 점검하며 DAYVIEW_ISOLATED_TEST 플래그는 Gradle 하위 프로세스에만 전달한다. 실제 DB에 이 플래그를 수동으로 켜지 않는다. 설정을 덮어쓸 수 있는 외부 Spring 환경변수는 제거한 전용 셸에서 실행한다.

내부 명령은 gradlew.bat --console=plain --rerun-tasks build jacocoTestReport다. XML에서 건너뛴 검사가 없는지 확인한 뒤 새 JAR을 dev로 기동해 HTTP 요청을 보낸다. 종료 시 생성한 자식 프로세스 트리와 임시 경로만 정리한다. 강제 종료 시 자동 정리가 보장되지 않는다. 일반 개발용 backend 디렉터리에서 .\gradlew.bat test만 실행하면 MySQL 조건부 검사는 생략된다.

## 검증 단위와 독립성

- 단위 테스트는 Spring 서버 없이 정책을 확인한다. AuthPolicyTest의 Given에서 저장소의 조회 결과를 stub으로 지정하고 When에서 가입을 시도한다. Then에서 409에 대응하는 도메인 오류와 saveAndFlush 미호출을 검증한다. 같은 Mockito 대역도 반환값을 준비할 때는 stub, 상호작용을 검증할 때는 mock 역할을 한다.
- WebMvcTest는 MVC 구성과 선택된 협력 객체만 로딩한다. 이름이 ReviewServiceTest인 클래스도 이 분류다. MockMvc는 소켓 없이 요청을 처리하며 테스트에 포함한 필터만 실행한다. SpringBootTest 기반의 별도 계약 테스트는 실제 애플리케이션 설정과 필터를 로딩한다.
- SQL 테스트는 H2 없이 실제 MySQL의 복합키, FK, 행 잠금과 트랜잭션을 사용한다. 기존 ReviewTransactionTest가 flush 이후 중복 연결 INSERT를 실행해 실제 예외와 롤백을 확인한다. 테스트별 롤백 또는 생성한 리뷰 삭제를 사용하며 충돌 테스트는 기존 fixture에서 중복 insert가 실패하는지 본다.
- HTTP 검사는 실제 서버와 DB를 통과한다. 두 사용자와 각 리뷰는 이 실행에서 새로 만든다. 한 시나리오 안에서는 생성한 ID와 쿠키를 다음 요청에 전달한다. 126개 요청이 각각 독립된 테스트라는 뜻은 아니다. 다른 실행의 데이터나 JUnit 메서드 순서는 전제하지 않는다.

## 실제 검증 결과

Windows에서 backend/scripts/verify.mjs로 MySQL 8.0.46을 격리 실행했다. 3306 전용 계정 환경변수가 없어 기존 DB는 사용하지 않았다. Docker나 H2도 사용하지 않았다.

| 구분 | WEEK 08 | WEEK 09 | 내용 |
| --- | ---: | ---: | --- |
| 단위 | 4 | 9 | 가입 사전 중복, 비밀번호 불일치와 없는 계정, 닉네임 충돌 무변경, 공개 링크 재발급 추가 |
| MockMvc 슬라이스 | 26 | 27 | 운영 문서 비인증 접근 거절 추가 |
| 전체 컨텍스트와 MySQL | 8 | 10 | 기존 트랜잭션·가입 경합 검사에 개발 문서 대조 및 운영 비활성 확인 추가 |
| Gradle 합계 | 38 | 46 | 실패와 건너뜀 모두 0 |
| 실제 HTTP 요청 | 104 | 126 | 별도 실행 건수로 Gradle 합계에서 제외 |

기존 104건은 임시 HTTP 스크립트의 요청 수였다. 로그인, 두 계정의 프로필·소유권·CRUD·검색·집계, 감정 중복 및 없는 ID, 공개 DTO 6개 필드, no-store, noindex, 링크 유지·폐기·재발급과 동시 변경을 저장소의 검증 스크립트로 옮겼다. JWT 변조와 만료, 잘못된 클레임, preflight, CSRF와 Origin 거절, 동시 재발급 3건 중 한 건 성공, 폐기·만료 쿠키, 로그아웃 후 재발급 거절 등을 포함해 22건을 추가했다. HTTP 204는 빈 문자열도 검사한다.

- OpenApiContractTest는 실제 RequestMappingHandlerMapping과 문서의 메서드·경로 집합 19개를 대조했다. 인증 조건, 성공 상태, 오류 항목, 생성 5개와 수정 8개 필수 필드를 확인했다. 별도 실행한 개발 서버의 JSON도 파싱했다.
- Chrome에서 Swagger UI의 작업 19개를 확인하고 실제 로그인으로 받은 임시 JWT를 UI의 메모리 인증 상태에 설정했다. GET /users/me의 Try it out과 Execute를 사용해 200 및 해당 테스트 계정의 응답을 확인했다. Swagger 실행 중 오류 이벤트는 0건이었다.
- 운영 프로필의 MockMvc 슬라이스는 익명 요청의 401을 확인했다. 전체 컨텍스트에서는 정상 JWT의 내 정보가 200인 상태에서 두 문서 주소 모두 404를 확인했다. 실제 운영 HTTPS 배포 실험은 하지 않았다.
- JaCoCo XML은 Gradle 테스트에서 실행된 애플리케이션 라인 585/670(87.3%), 분기 243/346(70.2%)을 기록했다. 별도 JVM의 HTTP 요청과 브라우저는 측정 밖이다. 보고서는 backend/build/reports/jacoco/test/html/index.html에 생성된다.

## 결함 검출과 한계

정상 테스트 통과 후 임시 복사본의 Review.changeVisibility에서 비공개로 전환해도 이전 slug를 유지하도록 변경했다. 복사본에서 gradlew.bat --offline test --tests com.dayview.review.VisibilityTest를 실행하자 privateReviewKeepsNoSlugAndRepublicationCannotRestoreOldLink가 20행의 null 검증에서 실패했다. 실행 1개 중 실패 1개였다. 원본 코드로 46개와 HTTP 126건을 다시 통과했다. 재현용 결함은 저장소에 적용하지 않았다.

Windows에서 MySQL 자식 프로세스가 남는 문제를 확인해 생성한 프로세스 트리를 종료한 다음 임시 경로를 검증하고 정리하도록 수정했다. 브라우저 검증은 일회성 Chrome 자동화로 수행했고 영구 HTTP 검사와 구분한다. 문서의 설명 및 모든 예시 값이 미래 구현과 일치하는지, 대규모 동시성, 실제 프록시·TLS, 미지원 Spring Boot 계열의 보안 패치 여부는 이 검사만으로 보장하지 않는다.

기존 5173과 8080의 프로세스는 유지했다. 격리 Chrome에서 localhost:5173을 별도 루프백 포트의 임시 프론트 빌드로 연결하고 요청 Origin과 쿠키 정책을 유지했다. 가상 회원 가입 API, 화면 로그인, 공개 리뷰 작성, 비공개 변경과 재공개, 쿠키 없는 공유 조회와 이전 링크 404를 확인했다. 공개 화면 320·375·1440px에서 가로 넘침이 없었다. 최초 세션 복원 401과 폐기 링크 404가 Chrome 네트워크 로그에 다시 나타났다. 과거 기록의 원인과 완전히 동일한지는 알 수 없다.
