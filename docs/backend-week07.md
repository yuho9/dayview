# Backend WEEK 07 · Spring Security와 인증 계약

[실행·권한 및 전체 API 명세](../backend/README.md) · [회원가입과 리뷰 입력 규칙](backend-week06.md)

## 요청 처리

워크북의 HandlerInterceptor는 DispatcherServlet이 핸들러를 선택한 뒤 preHandle에서 검사를 수행한다. DAYVIEW는 [Spring Security의 JWT 리소스 서버](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html)를 사용한다. Servlet 필터에서 CORS, CSRF, Bearer 인증과 인가를 처리한 후 MVC로 전달한다. 이 단계에서 거절된 요청은 컨트롤러 예외 처리기에 도달하지 않을 수 있어 AuthenticationEntryPoint와 AccessDeniedHandler도 error.code, error.message, error.fields 형식을 쓴다.

세션 생성 정책은 STATELESS다. form login, HTTP Basic 또는 개발용 사용자 대체 경로를 제공하지 않는다. CurrentUser는 검증된 JwtAuthenticationToken의 이름인 sub를 회원 ID로 사용한다. 테스트용 인증 객체는 src/test에만 있다. 조회와 변경은 소유자 조건을 포함하고 타인 리뷰는 없는 리뷰처럼 404를 반환한다. 클라이언트가 보낸 userId나 임의 헤더는 권한의 근거가 되지 않는다.

## FE WEEK 08 연동 순서

모든 경로는 /api/v1 기준이다. 성공 응답은 204를 제외하고 data로 감싼다. 회원가입 및 이메일·닉네임 중복 확인은 기존대로 공개한다. FE WEEK 07의 비인증 리뷰·마스터 요청은 이제 401이 정상이다.

1. GET /auth/csrf를 credentials: include 옵션으로 호출한다. 응답의 data.csrfToken은 메모리에 두고 브라우저가 HttpOnly XSRF-TOKEN 쿠키를 관리하게 한다. 페이지를 다시 열면 이 단계를 반복한다.
2. POST /auth/login에 email과 password만 JSON으로 보낸다. 로그인·재발급·로그아웃에는 모두 credentials: include 및 X-XSRF-TOKEN 헤더에 위 응답값이 필요하다. Origin은 브라우저가 설정한다. 이 세 요청에 만료된 Bearer를 첨부하지 않는다. 없는 이메일과 비밀번호 불일치는 같은 401 UNAUTHORIZED다. 회원가입과 같은 이메일 정규화를 적용하고 BCrypt matches로 검증한다.
3. 로그인 및 재발급은 200이며 data.accessToken, data.tokenType(Bearer), data.expiresIn(900초)을 반환한다. Access Token은 JS 메모리에만 둔다. Refresh는 JSON에 포함하지 않으며 Set-Cookie로 전달한다. 브라우저 저장소, Query Cache와 로그에 인증값을 넣지 않는다.
4. GET /users/me, PATCH /users/me 및 리뷰·카테고리·감정 요청에 Authorization 헤더로 Bearer와 공백, Access Token을 보낸다. 프로필 응답은 id, email, nickname, createdAt이다. PATCH는 nickname만 받는다. 기존 닉네임 규칙을 적용하며 타인과 중복되면 409 DUPLICATE_NICKNAME이다.
5. 보호 요청의 401 발생 시 POST /auth/refresh를 빈 본문으로 한 번만 호출한다. 동시 요청은 하나의 재발급 Promise를 공유한다. 여러 탭에서도 쿠키가 공유되므로 재발급을 조율한다. 성공한 경우에만 원 요청을 한 번 재시도한다. 로그인 실패나 재발급 실패를 재귀적으로 재시도하지 않는다. 403 FORBIDDEN은 Origin과 CSRF 설정부터 확인한다.
6. POST /auth/logout은 본문 없이 호출한다. 해당 Refresh만 폐기하고 같은 경로에 Max-Age=0으로 삭제 쿠키를 발급하며 204를 반환한다. 이미 폐기됐거나 쿠키가 없는 경우에도 유효한 CSRF와 Origin이 있으면 204다. 로그아웃 시 진행 중인 요청을 취소하고 메모리 토큰과 개인 Query Cache를 제거한다. 계정별 쿼리 키 분리도 FE에서 필요하다.

## 토큰 및 쿠키 정책

- Java 21, Spring Security 6.5.11, Nimbus JOSE JWT 9.37.4를 사용한다. JWT_SECRET은 안전한 난수 32바이트 이상을 표준 Base64로 인코딩해 환경변수로 주입한다. HS256으로 서명을 검증하고 양의 회원 ID인 sub, iss(https://dayview.local/auth), aud(dayview-api), iat, exp를 검사한다. 매 발급마다 jti를 새로 만든다. 허용 시간 오차는 0으로 두므로 서버 시계 동기화가 필요하다.
- dayview_refresh는 SecureRandom 32바이트를 패딩 없는 Base64URL로 인코딩한다. DB에는 ASCII 문자열의 SHA-256 소문자 64자리 해시만 기록한다. 발급 시점부터 7일이며 교체 시 7일이 다시 시작된다. 시간은 UTC다.
- Refresh와 CSRF 쿠키는 HttpOnly, SameSite=Strict, Path=/api/v1/auth, Domain 생략이다. prod는 Secure를 적용한다. 개발에서는 127.0.0.1과 localhost를 혼용하지 않고 Vite 프록시로 같은 사이트를 유지한다. 운영도 같은 사이트 HTTPS 구성이 전제다.
- dev 허용 출처는 http://127.0.0.1:5173과 http://localhost:5173이다. prod에서는 DAYVIEW_ORIGIN의 정확한 HTTPS 출처 하나만 허용한다. 메서드는 GET, POST, PUT, PATCH, DELETE, OPTIONS이며 허용 헤더는 Accept, Content-Type, Authorization, X-XSRF-TOKEN이다.
- [Spring Security CSRF 보호](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html)는 로그인 및 쿠키를 사용하는 재발급·로그아웃에 적용한다. 허용 출처와 전용 헤더가 필요하며 CookieCsrfTokenRepository의 쿠키와 Spring이 마스킹한 헤더 값을 검증한다. 회원가입은 자동으로 로그인하지 않으며 나머지 변경 요청은 명시적인 Bearer로 인증한다.

## 한계와 다음 설계

해시로 세션을 조회할 때 쓰기 잠금을 획득한다. 만료·폐기 세션은 401이고, 유효하면 기존 행의 revoked_at 기록과 새 행 INSERT를 한 트랜잭션에서 수행한다. 동시에 같은 값으로 요청하면 한 요청만 성공한다. 경쟁에서 실패한 응답은 성공한 새 쿠키를 지우지 않는다.

현재 스키마로는 이미 폐기된 행의 재사용을 거부할 수 있지만 후속 세션을 추적하거나 정상적인 동시 요청과 탈취를 구분할 수 없다. 교체가 먼저 끝난 뒤 이전 쿠키로 로그아웃하면 새 세션은 남을 수 있다. 향후 family_id, replaced_by_id, 폐기 사유와 절대 만료 시각을 추가하고 재사용 시 동일 계보를 폐기하는 정책을 검토한다. 만료 행 정리와 로그인 시도 제한도 운영 전 과제다.

Access Token은 서버 차단 목록이 없어 로그아웃 후에도 남은 유효시간 동안 사용 가능하다. 즉시 폐기하려면 jti 차단 목록이나 회원별 토큰 버전과 요청별 검증이 필요하다. 이번 단계에서는 스키마를 변경하지 않았다.

## 검증 기록

- 기존 3306은 전용 접속 환경변수가 없어 사용하지 않았다. 임시 루프백 MySQL 8.0.46에 기존 SQL을 적용하고 별도 dayview_app으로 실행했다. 기존 사용자 DB와 프론트엔드 파일은 변경하지 않았다.
- Gradle Wrapper의 오프라인 build를 실행했다. 테스트 37건이 통과했고 실패·오류·건너뜀은 0건이었다. 테스트 전용 JWT principal을 쓰는 기존 회귀 검사와 실제 서명 검사를 구분했다.
- 임시 HTTP 스크립트가 실제 dev JAR에 보낸 74건을 확인했다. 두 회원 가입, 로그인과 BCrypt 검증, 로그인 실패의 동일 응답, 프로필 조회·수정·중복과 userId 주입 거부를 검사했다. 두 회원의 리뷰 생성·조회·검색·페이지·집계·달력과 타인 상세·수정·삭제 404, 본인 PUT·DELETE 및 삭제 후 404를 확인했다.
- JWT 누락·서명 변조·만료·exp 누락·잘못된 발급자/대상/subject·미래 iat·허용하지 않은 알고리즘은 401이었다. 발급한 Refresh와 일치하는 해시 및 7일 만료를 DB에서 확인했다. 미제공·만료·폐기 세션은 거부됐다. 동일 쿠키로 동시 재발급 3건 중 1건만 200이었고 나머지는 401이었다. 로그아웃 후 재발급 실패와 기존 Access Token의 유효성을 확인했다.
- HTTP OPTIONS의 허용 출처와 자격 증명, Origin 누락·거부, CSRF 누락·오류, dev 쿠키 속성 및 삭제를 검사했다. 운영 Origin 누락 시 기동 거부를 확인했다. prod의 Secure 쿠키는 MockMvc로 CSRF 발급과 로그아웃 삭제 헤더를 검사했다. 실제 운영 TLS 배포 및 브라우저 인증 연동은 진행하지 않았다.
- 정상 응답에 필요한 Access Token, CSRF 값 및 Set-Cookie 전달을 제외하고 응답에 비밀번호·BCrypt 해시·Refresh 필드가 없는지 검사했다. 수집한 서버 로그에서 테스트용 자격 증명·토큰·세션 해시가 발견되지 않았다. 토큰이나 키는 이 문서에 남기지 않았다.
