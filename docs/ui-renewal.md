# DAYVIEW 대시보드와 사진 데모

[데스크톱 홈](screenshots/dayview-home.jpg) · [모바일 홈](screenshots/dayview-home-mobile.jpg)

## 격리 시연

실제 3306 데이터와 분리한다. Windows에서 Java 21, MySQL 8.0.46 서버와 클라이언트, Node.js 24, pnpm 12가 필요하다. 프로젝트 루트에서 아래 명령으로 시작한다. 입력한 값은 시연용으로만 사용한다. 영문 대소문자, 숫자와 특수문자를 포함해 8자 이상, UTF-8 72바이트 이하로 정한다.

```powershell
$credential = Read-Host '시연용 임시 비밀번호' -AsSecureString
try {
    $env:DAYVIEW_DEMO_PASSWORD = [Net.NetworkCredential]::new('', $credential).Password
    node backend/scripts/verify.mjs --demo
} finally {
    Remove-Item Env:DAYVIEW_DEMO_PASSWORD -ErrorAction SilentlyContinue
    $credential.Dispose()
}
```

검사가 끝나고 Isolated portfolio API on port 안내가 표시되면 다른 PowerShell에서 프로젝트 루트 기준으로 아래 명령을 실행한다. Vite는 시작할 때 프록시 대상 포트를 읽는다. 5173에서 실행 중인 서버가 있다면 해당 개발 서버에서 직접 종료 후 다시 띄운다.

```powershell
$env:DAYVIEW_API_PORT = Read-Host '방금 표시된 임시 API 포트'
Set-Location frontend
pnpm.cmd run dev
```

http://127.0.0.1:5173 에서 daisy@portfolio.invalid 와 직접 정한 시연용 비밀번호를 입력한다. 시연이 끝나면 첫 번째 터미널에서 Enter를 눌러 임시 서버와 MySQL 데이터를 정리한다. 일회성 검사는 --demo 없이 실행하면 자동 종료된다. 실제 사용자 계정에는 시드를 실행하지 않는다.

## 데이터와 화면

- database/demo/entries.json의 리뷰 42건은 공개 6건과 비공개 36건이다. seed.mjs가 서버에서 카테고리와 감정을 이름으로 찾아 실제 ID를 사용한다. 한국 날짜 기준 당월 8건, 나머지는 이전 달들에 분산한다. 같은 시연 계정에서 재실행하면 기존 제목을 건너뛴다. 수정된 제목의 영구 동기화는 지원하지 않는다.
- database/demo/images에는 이번에 생성한 사진 12장을 960×960 WebP로 보관한다. 원본 파일은 Vite의 정적 경로에 복사하지 않는다. 사용자 사진은 이 폴더에 기록하지 않는다.
- 홈의 전체 수와 평균은 summary, 달력은 calendar, 전체 최다 카테고리와 월별 차트는 인증된 category-counts 집계다. 동률은 카테고리 ID 순이다. 좋아요 대신 공개 리뷰 필터를 사용한다. 알림, 팔로우, 댓글은 추가하지 않았다.
- 데이지, 네잎클로버, 프로필, 반짝이, 꽃잎과 빈 화면은 직접 제작한 SVG다. 체크 패턴은 CSS로 만든다. 메뉴, 입력, 카드와 별점에 같은 디자인 토큰을 적용했다.

## 배포 전 수동 변경 검토

기존 3306 DB에 적용하지 않았다. database/05_review_images.sql은 dayview에 review_images 테이블 하나만 추가한다. 기존 리뷰 행은 그대로 둔다. DBA가 백업과 권한 검토 후 적용하고 전용 앱 계정에 이 테이블의 SELECT, INSERT, UPDATE, DELETE를 부여해야 한다. 시작 시 테이블 노출 여부를 확인하므로 적용 후 백엔드를 재시작한다. 기존 6개 테이블만 있어도 텍스트 기능은 유지되지만 사진 포함 저장은 503으로 거절한다.

이미지 UUID가 PK이며 review_id FK는 리뷰 삭제 시 CASCADE다. 0~2 범위의 position_index와 리뷰별 복합 UNIQUE가 사진 수와 정렬 순서를 제한한다. JPEG 본문과 썸네일은 서로 다른 MEDIUMBLOB이다. 목록은 키만 배치 조회하고 필요할 때만 바이너리를 가져온다. JPA와 같은 데이터소스의 JdbcTemplate으로 저장해 리뷰, 감정과 사진 교체를 한 트랜잭션으로 묶었다. 파일시스템 경로나 원래 파일명에 의존하지 않아 서버 인스턴스 교체 후에도 DB에서 읽을 수 있다.

서버는 파일당 5MiB, 요청당 16MiB, 한 변 8192px 및 1600만 화소까지 허용한다. 실제 디코더와 MIME을 대조하고 JPEG·PNG·WebP를 새 RGB 캔버스에 그려 긴 변 1600px와 480px JPEG로 다시 인코딩한다. EXIF를 복사하지 않는다. 투명 배경은 흰색으로 바뀌며 애니메이션, EXIF 방향 보정과 원본 보관은 지원하지 않는다. URL에는 JWT를 넣지 않는다. 개인 사진은 작성자 Bearer, 공개 사진은 현재 slug와 PUBLIC 조건을 매 요청 확인하며 no-store를 적용한다. 브라우저는 화면 이탈 시 임시 Blob URL을 해제한다. 이미 받은 복사본은 회수할 수 없다.

운영 전에는 업로드 동시성, 디코딩 메모리, 프록시 본문 한도, DB 백업 용량과 복제 비용을 점검한다. 대규모 서비스에서는 비공개 객체 저장소와 권한 확인 프록시, 파일 정리 작업을 검토한다. 공개 URL만 아는 사용자가 폐기 후에도 접근 가능한 장기 서명 URL은 사용하지 않는다.

## 검증

- frontend에서 pnpm.cmd run typecheck, typecheck:examples, lint, 임시 outDir build 성공.
- 격리 MySQL에서 Gradle 48건, 기존 HTTP 126건과 별도 사진 검증 성공. 손상·위장·용량 초과·개수 초과, 실제 교체와 잘못된 유지 키의 롤백, 타인 차단, 공개 철회·재공개 및 삭제 후 URL 차단을 확인했다. 시드 두 번 실행 후 목록 42건, 사진 12건, 이번 달 8건과 검색·집계를 확인했다.
- Chrome에서 로그인 후 홈, 상세, 캘린더, 내 정보, 목록, 검색, 타임라인, 작성, 공개 리뷰를 320·375·768·1440px에서 확인했다. 파일 선택으로 첨부하고 수정에서 기존 사진 제거 후 다른 사진을 저장했다. 잘못된 형식의 드롭 거절을 확인했다. 쿠키를 제거하고 공유 사진을 열었다. 로그인 전 refresh 401 외 오류는 관찰되지 않았다. 유효 사진의 실제 마우스 드래그, 운영 배포, 3306 적용과 장시간 부하 검증은 제외했다.
