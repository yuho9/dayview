# Backend WEEK 05 · 사용자별 검색과 집계

[실행 및 권한 설정](../backend/README.md) · [이전 프론트엔드 방식](frontend-week05.md)

## API 계약

모든 경로는 /api/v1 기준이다. 성공 응답은 data로 감싼다. 개발 서버는 dev 단독 프로필과 127.0.0.1 바인딩에서만 기동한다. 리뷰 소유자는 서버에서 1로 고정한다. 요청의 userId로 변경할 수 없다.

| GET 경로 | 입력과 응답 |
| --- | --- |
| /auth/check-email | email의 양끝 공백을 제거하고 도메인을 소문자로 바꾼다. 이메일 형식과 최대 254자를 검사한다. |
| /auth/check-nickname | nickname은 양끝 공백 제거 후 1~30 코드 포인트로 검사한다. 제어 문자는 허용하지 않는다. |
| /reviews/summary | totalCount는 소유자의 전체 건수, averageRating은 별점 합계를 건수로 나눈 값이다. 0건은 null이다. |
| /reviews/calendar | month는 YYYY-MM 필수다. 경험 날짜 기준으로 그 달의 첫날부터 마지막 날까지 묶어 date와 count 배열을 반환한다. 빈 달은 빈 배열이다. |
| /reviews | items, page, size, totalElements, totalPages를 유지한다. 경험 날짜, 시간, ID 내림차순이다. |

중복 확인은 사용 가능하면 data.available이 true이며 중복이면 false다. 잘못된 입력은 400이다. 이메일 로컬 부분의 대소문자를 변환하지 않고 DB의 UNIQUE와 동일한 비교 규칙을 사용한다. 기존 닉네임 길이 제약에 공백 및 제어 문자 검사를 보완했다. 중복 확인 후에도 동시 등록이 가능하므로 향후 가입 시 UNIQUE 충돌을 처리해야 한다. GET 쿼리의 개인 정보가 로그에 남을 수 있어 실습은 가상 값으로만 진행했다. 사용자 엔티티와 비밀번호 해시는 반환하지 않는다.

### 목록 조건

- keyword는 공백 제거 후 최대 1000자다. 제목 또는 본문에서 부분 문자열을 찾는다. LOCATE로 %와 _도 일반 문자로 검색한다.
- categoryId는 양수, rating은 1~5 정수, visibility는 PRIVATE 또는 PUBLIC이다.
- emotionIds는 양의 ID를 쉼표로 구분하거나 파라미터를 반복한다. 하나라도 일치하면 포함한다. EXISTS를 사용해 한 리뷰에 여러 태그가 일치해도 목록과 count에서 한 번만 센다.
- from과 to는 경험 날짜의 양쪽 경계를 포함한다. YYYY-MM-DD를 사용하며 시작이 종료보다 늦으면 400이다.
- 서로 다른 조건은 AND다. page 기본값은 0이며 size는 기본 6, 범위 1~100이다. 범위 밖 페이지는 빈 items를 반환한다.
- 예시 요청은 `GET /api/v1/reviews?keyword=검색&categoryId=2&rating=5&emotionIds=1,2&from=2026-12-11&to=2026-12-11&visibility=PUBLIC&page=0&size=6`이다.

## FE와 CORS

기존 ky와 Vite Proxy를 유지한다. 검색 URL의 query를 keyword로, 화면 페이지를 서버의 0부터 시작하는 page로 변환한다. 홈은 summary와 최신 6건을 병렬로 요청한다. 전체 페이지 다운로드와 브라우저 집계를 제거했다. 추가 조건은 목록과 검색의 펼침 영역에서 선택한다.

DevCors는 /api/v1/**에 http://127.0.0.1:5173 및 http://localhost:5173만 허용한다. GET과 POST, Accept와 Content-Type을 지정했다. 자격 증명은 허용하지 않는다. OPTIONS 사전 요청은 Spring MVC가 처리한다. CORS는 소유권 확인을 대체하지 않는다.

## 검증 기록

- 기존 3306은 TCP만 응답했다. DB_URL, DB_USERNAME, DB_PASSWORD가 없어 계정 존재 및 로그인은 확인하지 않았다. 관리자 설정은 변경하지 않았다. 격리 MySQL 8.0.46에서 TLS와 전용 계정, 기존 SQL, Spring Boot JAR을 사용했다.
- Gradle 오프라인 build에서 MVC 22개와 격리 DB 5개가 통과했다. 기존 롤백과 SQL 횟수 검사를 유지했다. 복수 감정 1, 2의 결과는 중복 없이 3건이며 두 페이지로 나누어 검증했다.
- 기존 7건에 101건을 트랜잭션으로 추가했다. MySQL AVG 결과가 3.963으로 반올림돼 COUNT와 SUM을 한 쿼리로 읽고 Java에서 나누도록 변경했다. 108건 평균 428/108, 윤일 100건, 3월 1일 1건을 확인하고 롤백했다. 기록 없는 소유자의 0건과 null 평균은 저장소와 응답 변환 테스트로 확인했다.
- HTTP에서 두 중복 확인의 중복·사용 가능·잘못된 입력, 복합 조건, 잘못된 필터, 타 회원 상세 404, 마스터 목록, POST 201 및 상세 재조회 일치를 확인했다.
- pnpm.cmd의 typecheck, typecheck:examples, lint 및 임시 경로 build가 통과했다. Chrome에서 홈 7건과 3.4점, 2페이지, 활동 4건과 감정 2 적용 후 2건, 새로고침 복원, 독서 검색 및 상세를 확인했다. 정상 흐름 콘솔 오류는 없었다.
- Chrome에서 127.0.0.1:5173 페이지가 프록시 없이 Spring Boot 포트로 직접 요청했다. Content-Type을 application/json으로 지정해 달력과 두 중복 확인에서 OPTIONS와 GET 200을 확인했다. 허용되지 않은 헤더와 다른 루프백 포트의 Origin은 각각 OPTIONS 403으로 차단됐다.
- 가입·로그인, JWT, 수정·삭제, 가입 폼과 완성된 달력 화면은 후속 범위다.
