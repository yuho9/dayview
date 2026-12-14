# DAYVIEW Backend WEEK 03

Java 21, Gradle Wrapper 8.14.4, Spring Boot 3.5.16, Spring Web과 JdbcTemplate을 사용한다. [3.5.16은 3.5 계열의 마지막 OSS 릴리스](https://spring.io/blog/2026/06/25/spring-boot-3-5-16-available-now/)다. 내장 Tomcat은 [보안 패치 목록](https://tomcat.apache.org/security-10.html)을 검토해 10.1.63으로 맞췄다. 운영 전에는 지원 중인 버전으로 이전하고 사용자 인증을 구현해야 한다.

## 기존 개발 서버 연결 준비

대상은 MySQL 8.0.46의 로컬 dayview다. 기존 WEEK 02 테이블과 회원 1이 필요하다. 서버는 DDL이나 초기 데이터를 실행하지 않는다. 기존 DB에 초기화 SQL을 다시 실행하지 않는다.

Workbench의 Local instance MySQL80은 localhost:3306의 root로 연결되었다. 기존 CLI의 dayview 로그인 경로에는 127.0.0.1과 다른 사용자 yuho가 등록돼 있고 포트 지정은 없다. 1045는 인증 거부이며 계정 존재, 허용 호스트, 비밀번호 중 어느 것이 원인인지 이 결과만으로 확정할 수 없다. 관리자 계정을 애플리케이션에 사용하지 않는다.

### 사용자가 직접 할 설정

1. Workbench에서 기존에 승인된 관리자 연결의 Users and Privileges를 연다. 새 사용자 dayview_app을 만들고 접속 호스트는 127.0.0.1로 제한한다. 고유한 비밀번호는 비밀번호 관리자로 만들어 Workbench 입력란에서만 설정한다. 관리자 역할·전체 스키마 권한은 부여하지 않는다. 이미 같은 계정이 있다면 덮어쓰지 말고 권한부터 확인한다.
2. 권한이 있는 사용자가 아래 내용만 Workbench에서 적용한다. 이미 다른 권한이 있는 계정에서는 아래 GRANT만으로 기존 권한이 없어지지 않는다.

```sql
ALTER USER 'dayview_app'@'127.0.0.1' REQUIRE SSL;
GRANT SELECT ON dayview.categories TO 'dayview_app'@'127.0.0.1';
GRANT SELECT ON dayview.emotion_tags TO 'dayview_app'@'127.0.0.1';
GRANT SELECT, INSERT ON dayview.reviews TO 'dayview_app'@'127.0.0.1';
GRANT SELECT, INSERT ON dayview.review_emotions TO 'dayview_app'@'127.0.0.1';
```

3. 본인 PowerShell에서 비밀번호는 프롬프트로만 입력한다. 아래 조회로 계정과 대상 스키마, 소유자별 조회 가능 여부를 확인한다.

```powershell
mysql --no-defaults --protocol=TCP --host=127.0.0.1 --port=3306 --ssl-mode=REQUIRED --user=dayview_app --password dayview -e "SELECT CURRENT_USER(), DATABASE(), VERSION(); SELECT COUNT(*) FROM reviews WHERE user_id=1;"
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
    java -jar build/libs/dayview-0.1.0.jar --spring.profiles.active=dev
} finally {
    $secret.Dispose()
    Remove-Item Env:DB_PASSWORD -ErrorAction SilentlyContinue
}
```

다른 터미널에서 `curl.exe -i "http://127.0.0.1:8080/api/v1/reviews?categoryId=2&page=0&size=6"`으로 확인한다. 기동 로그만으로는 DB 연결 여부를 판단할 수 없다.

## API 계약

dev 단독 프로필과 IPv4 루프백만 허용한다. 로그인 기능은 없으며 모든 요청은 서버 내부 회원 1로 처리한다. 로컬의 다른 프로세스도 접근할 수 있으므로 외부 프록시나 포트 공유를 사용하지 않는다.

| 경로 (/api/v1 기준) | 동작 |
|---|---|
| GET /categories, GET /emotions | data 배열에 id와 name만 반환 |
| GET /reviews | data 안에 items, page, size, totalElements, totalPages. page는 0부터, size는 기본 6, 최대 100. categoryId 선택. 경험 날짜·시간·ID 내림차순 |
| GET /reviews/{id} | 내 리뷰만 조회. 타인 소유와 없는 리뷰는 모두 404 |
| POST /reviews | 201, Location 및 data에 생성된 내 리뷰. 실제 연결 시 영구 저장되므로 테스트에는 격리 DB 사용 |

작성 필수 값은 title(공백 제외 유효한 제목, 최대 50자), rating(정수 1~5), categoryId, emotionIds(빈 배열 허용, 중복 금지), experiencedDate(YYYY-MM-DD)다. content(최대 1000자)와 experiencedTime(HH:mm)은 생략하거나 null로 보낼 수 있다. visibility는 생략하거나 PRIVATE만 허용한다. userId와 shareSlug 등 추가 필드는 400이다. 감정 연결과 리뷰는 함께 커밋하거나 롤백한다. 응답의 시간은 HH:mm, 등록·수정 시각은 UTC다.

## 검증 범위

기본 빌드는 DB 없이 서비스 단위 테스트를 실행한다. ReviewTransactionTest는 일회용 로컬 MySQL에만 DAYVIEW_ISOLATED_TEST=true와 전용 접속 환경변수를 전달해 실행한다. 실제 개발 DB에서 이 플래그를 켜지 않는다. 임시 인스턴스에서 감정 연결 INSERT를 두 번 호출해 PK 충돌을 만들고 부모와 연결 건수가 모두 이전과 같은지 검사한다. 롤백해도 AUTO_INCREMENT 값은 건너뛸 수 있다.

3306의 기존 서버는 전용 계정이 준비되지 않아 JDBC와 HTTP, 제약조건 및 실행 계획 확인이 남아 있다.
