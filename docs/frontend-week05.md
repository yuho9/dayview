# Frontend WEEK 05 · REST API 조회

## 로컬 실행

[백엔드 설정](../backend/README.md)에 따라 Workbench에서 127.0.0.1 전용 dayview_app 계정의 TLS와 테이블별 최소 권한을 확인한다. DB_URL, DB_USERNAME, DB_PASSWORD는 Spring Boot 실행 세션에만 지정한다. 비밀번호는 보안 입력을 사용하고 저장소나 브라우저 환경변수에 넣지 않는다.

개발 프로필 서버 기동 후 frontend에서 `pnpm.cmd run dev`를 실행한다. VITE_API_BASE_URL 기본값은 /api/v1이다. Vite 개발 서버와 preview는 이 경로를 127.0.0.1의 8080 포트로 전달한다. 포트를 바꾸면 Vite 실행 전에 DAYVIEW_API_PORT를 맞춘다. 개발용 회원 1의 기록만 조회한다.

## Promise와 요청 수명

- Vite가 5173에서 실행 중이면 Node 24에서 `node examples/week05/fetch-reviews.ts`로 확인한다. 다른 포트는 DAYVIEW_PREVIEW_PORT로 지정한다.
- fetch가 반환하는 Promise는 HTTP 오류 응답에도 이행될 수 있어 response.ok를 확인한다. async 함수 안에서 await로 응답과 JSON 변환을 순서대로 기다린다. 호출부의 then은 성공 건수를 출력하고 catch는 거부된 Promise를 처리한다. await를 쓰는 호출부에서는 try/catch로 같은 흐름을 표현할 수 있다.
- 서비스는 ky 2.3.0으로 data 래퍼와 내부 필드를 검사한다. HTTP 상태, 네트워크 실패, 8초 시간 초과, JSON 형식 오류를 구분한다. 자동 재시도는 0회다. 다시 시도 버튼이 요청 횟수 상태를 변경한다.
- useRequest는 요청 함수나 시도가 바뀌면 로딩을 표시한다. useEffect 정리 시 AbortController로 중단하고 취소된 결과는 반영하지 않는다. 실패 시 Mock으로 대체하지 않는다.

## 화면과 계약

GET /api/v1 아래 categories와 emotions는 선택지와 감정 안내에 사용한다. reviews 목록은 categoryId와 size=6, page=URL 페이지−1을 보낸다. reviews/{id}는 유효한 ID만 조회하며 404를 별도로 안내한다. 응답의 category 객체, emotions 배열, nullable 필드와 페이지 정보를 검사한다.

홈과 키워드·별점 필터는 해당 범위의 모든 페이지를 100건씩 읽는다. 총건수 변경이나 ID 중복을 감지하면 집계를 중단한다. 검색어만 바뀌면 받은 전체 결과를 다시 필터링한다. 데이터 증가 시 요청 비용이 커지고 동시 변경에 대한 스냅샷은 보장되지 않는다. BE WEEK 05에서 서버 키워드·별점·감정 필터와 통계 API를 검토한다. PUT/DELETE 미지원으로 별점은 읽기 전용이다. 서버 응답은 컴포넌트 메모리에만 둔다.

## 검증

- pnpm.cmd run typecheck, typecheck:examples, lint, build 모두 통과했다. 실습에서 앱 타입을 가져오던 경로 오류는 독립적인 응답 검사로 해결했다. 빌드는 기존 dist 밖의 임시 폴더에 출력했다.
- 3306은 포트 응답만 확인했다. 전용 계정 환경변수가 없어 로그인하지 않았다. 별도 루프백 MySQL 8.0.46에 기존 SQL로 준비한 8건과 Spring Boot JAR, Vite preview, Chrome을 사용했다.
- fetch 실습은 6/7건을 출력했다. Chrome Network에서 네 GET 경로의 200과 타 회원 리뷰 8의 404를 확인했다. 홈 7건과 평균 3.4점, 두 번째 페이지 새로고침, 활동 4건·장소 0건, 빈 검색어와 독서 검색 후 상세 이동, 잘못된 ID 안내를 확인했다.
- Chrome에서 요청을 보류한 뒤 카테고리를 빠르게 변경해 최신 결과 유지와 로딩을 확인했다. 간결형·접힌 사이드바 복원, 375/980/1440px에서 1/2/3열과 가로 넘침 없음을 확인했다. 정상 이동 중 콘솔 오류는 없었다.
- Chrome 요청 가로채기로 HTTP 500, 깨진 JSON, 연결 실패, 시간 초과를 재현하고 수동 재시도로 복구했다. 실제 Spring Boot 중단 시 Vite가 502를 반환했다. 처음에 500으로 가정했던 검증을 바로잡고 서버 재시작 후 같은 요청이 200으로 복구되는 것을 확인했다. 100건 초과 데이터의 다중 페이지 집계는 미검증이다.
