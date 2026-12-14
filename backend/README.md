# DAYVIEW Backend WEEK 09

Java 21, Gradle Wrapper 8.14.4, Spring Boot 3.5.16, Spring Web, Spring Data JPA, Bean Validation, Spring Security 및 OAuth2 Resource Server을 사용한다. [3.5.16은 3.5 계열의 마지막 OSS 릴리스](https://spring.io/blog/2026/06/25/spring-boot-3-5-16-available-now/)다. 내장 Tomcat은 [보안 패치 목록](https://tomcat.apache.org/security-10.html)을 검토해 10.1.63으로 맞췄다. 운영 전에는 지원 중인 버전으로 이전하고 운영 보안을 별도로 점검해야 한다.

## 기존 개발 서버 연결 준비

대상은 MySQL 8.0.46의 로컬 dayview다. 기존 WEEK 02 테이블 6개가 필요하다. 회원은 가입 API로 생성한다. 샘플 회원은 로그인할 수 없다. 서버는 DDL이나 초기 데이터를 실행하지 않는다. 기존 DB에 초기화 SQL을 다시 실행하지 않는다.

Workbench의 Local instance MySQL80은 localhost:3306의 root로 연결되었다. 기존 CLI의 dayview 로그인 경로에는 127.0.0.1과 다른 사용자 yuho가 등록돼 있고 포트 지정은 없다. 1045는 인증 거부이며 계정 존재, 허용 호스트, 비밀번호 중 어느 것이 원인인지 이 결과만으로 확정할 수 없다. 관리자 계정을 애플리케이션에 사용하지 않는다.

### 사용자가 직접 할 설정

1. Workbench에서 기존에 승인된 관리자 연결의 Users and Privileges를 연다. 새 사용자 dayview_app을 만들고 접속 호스트는 127.0.0.1로 제한한다. 고유한 비밀번호는 비밀번호 관리자로 만들어 Workbench 입력란에서만 설정한다. 관리자 역할·전체 스키마 권한은 부여하지 않는다. 이미 같은 계정이 있다면 덮어쓰지 말고 권한부터 확인한다.
2. 권한이 있는 사용자가 아래 내용만 Workbench에서 적용한다. 이미 다른 권한이 있는 계정에서는 아래 GRANT만으로 기존 권한이 없어지지 않는다.

```sql
ALTER USER 'dayview_app'@'127.0.0.1' REQUIRE SSL;
GRANT REFERENCES ON dayview.users TO 'dayview_app'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE (nickname, updated_at) ON dayview.users TO 'dayview_app'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE (revoked_at) ON dayview.refresh_sessions TO 'dayview_app'@'127.0.0.1';
GRANT SELECT ON dayview.categories TO 'dayview_app'@'127.0.0.1';
GRANT SELECT ON dayview.emotion_tags TO 'dayview_app'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE ON dayview.reviews TO 'dayview_app'@'127.0.0.1';
GRANT SELECT, INSERT, DELETE ON dayview.review_emotions TO 'dayview_app'@'127.0.0.1';
```

로그인에는 BCrypt 해시를 포함한 users 조회가 필요하다. refresh_sessions의 폐기 시각과 users의 닉네임·수정 시각에 한해 UPDATE를 허용한다. 기존 권한과 비교해 필요한 것만 관리자가 적용한다. DDL·전역 권한은 필요 없다.

3. 본인 PowerShell에서 비밀번호는 프롬프트로만 입력한다. 아래 조회로 계정과 대상 스키마, 세션 테이블 조회 가능 여부를 확인한다.

```powershell
mysql --no-defaults --protocol=TCP --host=127.0.0.1 --port=3306 --ssl-mode=REQUIRED --user=dayview_app --password dayview -e "SELECT CURRENT_USER(), DATABASE(), VERSION(); SELECT COUNT(*) FROM refresh_sessions;"
```

4. backend 디렉터리의 PowerShell에서 실행한다. 비밀번호는 파일이나 명령 인자에 넣지 않는다. 실행 중 프로세스 환경변수에는 값이 있으므로 공유 환경에서 사용하지 않는다.

```powershell
.\gradlew.bat build
if ($LASTEXITCODE -ne 0) { throw '빌드 실패' }
$env:DB_URL = 'jdbc:mysql://127.0.0.1:3306/dayview'
$env:DB_USERNAME = 'dayview_app'
$secret = Read-Host 'DAYVIEW DB password' -AsSecureString
try {
    $env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', $secret).Password
    $keyBytes = New-Object byte[] 48
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($keyBytes)
    $rng.Dispose()
    $env:JWT_SECRET = [Convert]::ToBase64String($keyBytes)
    [Array]::Clear($keyBytes, 0, $keyBytes.Length)
    java -jar build/libs/dayview-0.1.0.jar --spring.profiles.active=dev
} finally {
    $secret.Dispose()
    Remove-Item Env:JWT_SECRET -ErrorAction SilentlyContinue
    Remove-Item Env:DB_PASSWORD -ErrorAction SilentlyContinue
}
```

로컬 예시는 매번 임시 서명 키를 만든다. 재기동하면 이전 Access Token은 검증되지 않는다. 키와 DB 비밀번호는 출력하거나 파일에 저장하지 않는다. 다른 터미널에서 `curl.exe -s -o NUL -w "%{http_code}" http://127.0.0.1:8080/api/v1/reviews`로 비인증 401을 확인한다.

## API 문서와 자동 검증

개발 프로필에서 springdoc-openapi-starter-webmvc-ui 2.8.17이 사진·카테고리 집계 포함 24개 작업을 제공한다. 기본 주소는 [Swagger UI](http://127.0.0.1:8080/swagger-ui/index.html)와 [OpenAPI JSON](http://127.0.0.1:8080/v3/api-docs)이다. 운영 프로필은 기본적으로 두 경로를 비활성화한다.

Swagger UI에서 BearerJWT에 격리 테스트용 Access Token을 입력하면 보호된 GET을 실행할 수 있다. 인증 정보를 영속화하지 않는다. 쓰기 작업은 명세만 제공한다. 로그인·재발급·로그아웃에는 지정된 프론트 Origin과 XSRF-TOKEN 쿠키, X-XSRF-TOKEN 헤더가 필요하다. 재발급에는 dayview_refresh 쿠키도 필요하다. 요청 예시의 비밀값은 가려져 있다.

저장소 루트에서 Windows용 `node backend/scripts/verify.mjs`를 실행한다. Node 24, Java 21, MySQL 8.0.46 클라이언트와 서버 실행 파일이 필요하다. 임시 인스턴스에 한해 전체 Gradle 테스트와 JaCoCo, 실제 HTTP 회귀 검사를 진행한다. [WEEK 09 실행 절차와 결과](../docs/backend-week09.md)를 참고한다.

## 사진과 카테고리 집계

[시연 실행과 마이그레이션 검토](../docs/ui-renewal.md)를 먼저 확인한다. 기존 JSON 작성·수정은 그대로 사용하고 사진이 있으면 응답에 images UUID 배열이 추가된다. 기존 JSON 수정은 사진을 유지한다. 사진 전용 작성과 수정은 multipart/form-data이며 JSON 파트의 Content-Type은 application/json이다.

| /api/v1 기준 | 계약 |
| --- | --- |
| GET /reviews/category-counts | 선택 month=YYYY-MM, 생략하면 전체. data에 id, name, count 배열 |
| POST /reviews/illustrated | review JSON과 files 1~3개. 201 |
| PUT /reviews/{id}/illustrated | review 전체 JSON, keep JSON에 기존 순서대로 유지할 UUID 배열, 선택 files. 빈 배열만 보내면 전체 제거. 200 |
| GET /reviews/{id}/images/{image} | 작성자만 JPEG 조회, thumbnail=true로 축소본 |
| GET /public/reviews/{slug}/images/{image} | 현재 공개 slug에 속하는 JPEG만 비인증 조회 |

## API 계약

dev와 prod 중 정확히 하나와 IPv4 루프백을 요구한다. JWT_SECRET은 32바이트 이상 안전한 난수의 표준 Base64다. prod에서는 별도 비밀 관리 시스템에서 환경변수를 주입하고 HTTPS 단일 DAYVIEW_ORIGIN(경로와 끝 슬래시 제외), 유효한 TLS 인증서와 키, SERVER_SSL_ENABLED=true가 필요하다. 운영 배포는 이번 범위에서 제외한다.

[WEEK 07 인증 순서와 FE 연동 계약](../docs/backend-week07.md)을 먼저 확인한다. 공개 요청은 회원가입, 중복 확인, CSRF 발급과 단일 공개 리뷰 GET이다. 로그인·재발급·로그아웃은 Bearer 없이 허용 Origin과 CSRF 헤더 및 쿠키를 요구한다. 나머지 API는 Authorization 헤더의 Bearer JWT가 필요하다.

| 경로 (/api/v1 기준) | 동작 |
|---|---|
| GET /auth/csrf | data.csrfToken과 HttpOnly XSRF-TOKEN 쿠키 |
| POST /auth/login | email과 password. 200, data에 accessToken, tokenType, expiresIn 및 별도 Refresh 쿠키 |
| POST /auth/refresh | Refresh 쿠키 교체, 로그인과 같은 200 응답 |
| POST /auth/logout | Refresh 폐기, 쿠키 삭제, 204 |
| GET /users/me | 현재 회원의 id, email, nickname, createdAt |
| PATCH /users/me | nickname만 입력. 200과 갱신된 내 정보 |
| GET /categories, GET /emotions | data 배열에 id와 name만 반환 |
| GET /reviews | data 안에 items, page, size, totalElements, totalPages. page는 0부터, size는 기본 6, 최대 100. keyword, categoryId, rating, emotionIds, from, to, visibility 선택. 경험 날짜·시간·ID 내림차순 |
| POST /auth/signup | email, nickname, password로 가입한다. 201과 data에 id, email, nickname, createdAt만 반환 |
| GET /public/reviews/{slug} | 인증 없이 PUBLIC만 조회한다. 200 data 또는 404, no-store |
| PUT /reviews/{id} | 작성자 리뷰의 8개 필드를 전체 교체한다. 200과 data에 갱신된 리뷰 반환 |
| DELETE /reviews/{id} | 내 리뷰와 감정 연결 삭제. 204, 본문 없음 |
| GET /auth/check-email?email=... | data.available에 이메일 사용 가능 여부 |
| GET /auth/check-nickname?nickname=... | data.available에 닉네임 사용 가능 여부 |
| GET /reviews/summary | data.totalCount와 data.averageRating. 내 리뷰가 없으면 0과 null |
| GET /reviews/calendar?month=YYYY-MM | data에 경험 날짜별 {date, count} 배열. 기록이 있는 날만 오름차순 |
| GET /reviews/{id} | 내 리뷰만 조회. 타인 소유와 없는 리뷰는 모두 404 |
| POST /reviews | 201, Location 및 data에 생성된 내 리뷰. 실제 연결 시 영구 저장되므로 테스트에는 격리 DB 사용 |

작성 필수 값은 title(공백 제외 유효한 제목, 최대 50자), rating(정수 1~5), categoryId, emotionIds(빈 배열 허용, 중복 금지), experiencedDate(YYYY-MM-DD)다. content(최대 1000자)와 experiencedTime(HH:mm)은 생략하거나 null로 보낼 수 있다. POST에서 visibility 생략 시 PRIVATE이며 PUT은 필수다. PRIVATE와 PUBLIC만 허용한다. userId와 shareSlug 등 추가 필드는 400이다. 감정 연결과 리뷰는 함께 커밋하거나 롤백한다. 응답의 시간은 HH:mm, 등록·수정 시각은 UTC다.

[WEEK 06 가입 정책과 PUT 필수 필드, 공통 오류 및 검증 결과](../docs/backend-week06.md)

오류는 error.code, error.message, error.fields로 반환한다. 입력 오류 400, 인증 실패 401, 접근 거부 403, 미존재·타인 리뷰 404, 이메일·닉네임 중복 409, 예상하지 못한 서버 오류 500을 구분한다. 허용 헤더에 Authorization과 X-XSRF-TOKEN을 추가했다.

## 검증 범위

기본 빌드는 DB 없이 MVC와 서비스 검증 테스트를 실행한다. MySQL 조건부 테스트는 일회용 로컬 MySQL에만 DAYVIEW_ISOLATED_TEST=true와 전용 접속 환경변수를 전달해 실행한다. 실제 개발 DB에서 이 플래그를 켜지 않는다. 임시 인스턴스에서 감정 연결을 flush한 뒤 동일 키를 다시 삽입해 PK 충돌을 만들고 부모와 연결 건수가 모두 이전과 같은지 검사한다. 롤백해도 AUTO_INCREMENT 값은 건너뛸 수 있다.

3306은 전용 계정 환경변수가 없어 로그인 및 권한 확인이 남아 있다.

[검색 조건, 중복 확인 정책, CORS 및 WEEK 05 검증](../docs/backend-week05.md)

[JDBC와 JPA 비교 및 검증 결과](../docs/backend-week04.md)

[WEEK 08 공유 계약 및 트랜잭션 검증](../docs/backend-week08.md)

공개 전환 시 작성자 응답의 shareSlug로 /share/{slug} 주소를 만든다. 공개 GET의 data에는 title, content, rating, category(이름), emotions(이름 배열), experiencedDate만 포함한다. 링크는 누구든 재전달할 수 있다. 비공개 전환과 삭제는 기존 링크를 무효화한다.
