# Frontend WEEK 09 — DAYVIEW와 App Router

## 적용 범위와 실행

워크북의 필수 미션은 전체 Next.js 마이그레이션이다. DAYVIEW에서는 작동 중인 Vite MVP를 유지하고 독립 실습으로 범위를 조정했다. examples/week09-nextjs를 루트에 두어 frontend의 examples/**/*.ts 검사, ESLint, package.json과 lockfile을 분리했다.

Node 24.22.1, pnpm 12.16.1, Next.js 16.5.1(설치 패키지 engines는 Node >=20.9.0), React 및 React DOM 19.3.1, TypeScript 5.9.3을 사용했다. [Next 설치 안내](https://nextjs.org/docs/app/getting-started/installation)와 실제 빌드로 호환성을 확인했다.

PowerShell에서 examples/week09-nextjs로 이동해 다음 명령을 실행한다.

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd run typecheck
pnpm.cmd run lint
pnpm.cmd run build
pnpm.cmd run start --hostname 127.0.0.1
```

개발 시 pnpm.cmd run dev --hostname 127.0.0.1을 사용한다. 기본 포트는 3000이다. 공개 조회만 별도 로컬 Spring Boot가 필요하다. 서버 프로세스의 DAYVIEW_API_PORT로 127.0.0.1의 API 포트를 지정하며 기본은 8080이다. 백엔드가 중단되면 오류 경계에서 재시도를 안내한다. 실제 공개 데이터 대신 예시를 표시하지 않는다.

## App Router와 렌더링

Vite는 TanStack Router의 생성된 routeTree와 Outlet, URL 검색 조건, 브라우저의 Query 요청을 조합한다. Next는 app/layout.tsx의 공통 내비게이션과 각 경로의 page.tsx를 조합한다. (journal)은 URL에 나타나지 않는 Route Group이다. 해당 그룹에만 loading.tsx를 둔다. app/error.tsx가 실패 시 재시도를, not-found.tsx가 없는 경로와 폐기된 링크를 처리한다. 공유 경로는 상위 로딩 경계를 피하고 서버가 조회 결과에 따라 404를 결정한다.

| 경로 | next build | 실제 역할 |
| --- | --- | --- |
| / | ○ | 서비스 소개와 Link, 정적 HTML |
| /new | ○ | 빌드 시 생성된 질문과 별점 선택 |
| /login | ○ | 정적 폼 껍데기와 브라우저 입력 검사, useRouter로 소개 이동 |
| /demo/[id] | ƒ | 요청 시 params를 await하고 서버 모듈의 예시 JSON에서 1 또는 2 조회 |
| /share/[slug] | ƒ | 요청마다 공개 API를 서버에서 조회 |

- SSG는 ○ 세 경로에서 빌드 시 렌더링을 확인했다. SSR은 ƒ 두 경로에서 사용했다. Server Component도 정적으로 생성될 수 있다.
- CSR은 기존 Vite의 개인 화면에서 사용한다. 실습의 별점과 폼은 초기 HTML에 hydration 후 이벤트가 연결된다. 페이지 전체를 CSR로 강제하지 않았다.
- ISR은 주기적으로 갱신할 소개 콘텐츠가 많아질 때 고려한다. 공개 철회가 즉시 반영돼야 하는 공유 경로에는 부적합하다. 재생성 주기를 지정하지 않았다.
- PPR은 정적인 외곽과 요청 시 완성할 부분을 나누는 방식이다. 이번에는 cacheComponents를 false로 명시했다. loading.tsx 사용만으로 PPR을 검증했다고 판단하지 않았다. [Cache Components 문서](https://nextjs.org/docs/app/getting-started/cache-components)를 참고했다.

기본 레이아웃과 페이지를 서버에 두고 rating.tsx, login-form.tsx, error.tsx만 클라이언트 경계로 지정했다. use client 모듈이 직접 import하는 의존성도 클라이언트 그래프에 포함되므로 서버 데이터 로더는 이 경계 밖에 둔다. 로그인은 연습 입력만 검사하고 전송·저장하지 않는다. 서버 렌더링에서 window와 Web Storage를 읽지 않는다. 향후 개인 화면에만 Client Provider를 두고 QueryClient는 세션별로 분리한다. Zustand 화면 설정은 hydration 후 복원하며 인증과 Single Flight를 서버 전역 변수에 옮기지 않는다.

## 공개 데이터와 에셋

공개 조회는 GET /api/v1/public/reviews/{slug}에 쿠키나 Bearer를 넘기지 않는다. 소문자 UUID 검사, 리다이렉트 거부, force-dynamic과 fetch no-store를 사용한다. 공유 제목은 고정이며 사용자 데이터가 들어가지 않는다. robots와 X-Robots-Tag를 noindex, nofollow로 설정했다. 격리 MySQL 8.0.46과 Spring Boot에서 공개 HTML 본문과 private, no-cache, no-store, max-age=0, must-revalidate 헤더를 확인했다. 비공개 전환 후 같은 URL은 404였고 이전 본문도 없었다. 이미 읽은 화면이나 복사본을 원격으로 회수하지는 못한다.

기존 hills.svg(4,899바이트)를 next/image의 780×310 장식 이미지로 사용한다. 첫 화면 이미지여서 preload하고 SVG는 변환하지 않는다. next/font/local로 @fontsource/lora의 라틴 600 WOFF2를 제공하며 한글은 시스템 서체로 표시한다. Chrome에서 이미지 로딩과 폰트 요청 1건을 확인했다. Vite는 같은 SVG를 배경으로 유지하고 시스템 폰트를 사용한다. 지연 로딩이 필요한 대형 사진은 없었다.

## Vite 품질 개선과 검증

기존 Vite의 autoCodeSplitting을 유지하고 App의 Header, Sidebar와 표시 설정 구독을 인증 후 불러오는 Dashboard로 옮겼다. 로그인과 공유 방문자는 대시보드를 마운트하지 않는다. 인증된 첫 방문에는 청크 추가 요청 비용이 있다. 기존 Query 캐시와 인증·재발급은 유지했다. 반복 호출이나 렌더 횟수 개선은 계측하지 않았다.

동일한 Vite 8.4.0 설정에서 pnpm.cmd run build --outDir로 각기 빈 임시 경로에 빌드했다. 진입 JS는 413.22 → 364.35 kB, Vite gzip 추정치는 133.95 → 118.14 kB였다. HTML에서 직접 로드한 JS는 각각 하나였다.

두 번째 Vite preview 연결이 거부되어 최종 비교는 두 빌드 모두 같은 임시 로컬 정적 서버로 제공했다. Chrome 캐시를 끄고 1440px에서 같은 실제 공개 리뷰를 열었다. 본문 표시 후 Resource Timing으로 확인한 JS만 합산했다.

| 공개 링크 직접 진입 | 변경 전 | 변경 후 |
| --- | ---: | ---: |
| JS 요청 | 3 | 5 |
| 원본 합계(B) | 415,338 | 375,595 |
| 파일별 Node gzipSync 합계(B) | 133,713 | 121,782 |

압축 추정량은 11,931바이트 감소하고 요청은 2건 늘었다. 이 값은 실제 전송 시간이나 LCP 개선율을 뜻하지 않는다. 개인 대시보드의 전체 로딩 시간은 측정하지 않았다.

index.html에 noindex,nofollow를 설정하고 공유 화면에 고정 title을 적용했다. Chrome 격리 프로필에서 실제 링크 복사 버튼을 누르고 클립보드 문자열과 공개 주소가 같은지 대조했다. 쓰기 권한을 거부하면 읽기 전용 주소로 초점을 옮기고 전체 선택 및 수동 복사를 안내한다. 비보안 환경에서 API가 없을 때도 같은 예외 경로를 사용한다. 비보안 배포 환경은 별도로 실행하지 않았다.

## 검증 범위와 결정

- Vite 앱·기존 실습 typecheck, lint, 분리 build가 통과했다. 기존 5173 개발 서버와 격리 백엔드에서 연습 계정 가입, 로그인, 홈과 목록 조회, 리뷰 삭제 및 삭제 링크 404, 리뷰 공개 작성, 수정, 비공개 전환, 재공개, 쿠키 없는 공유 조회와 폐기 링크를 확인했다. 공유 화면 두 방문에서 공개 API만 총 두 번 호출했다. 320·375·1440px에서 가로 넘침이 없었다.
- WEEK 08 흐름을 반복하면서 Chrome Log.entryAdded 2건을 재현했다. 세션 쿠키가 없는 최초 auth/refresh의 401과 폐기된 public/reviews 링크의 404였다. 각각 로그인 폼과 찾을 수 없음 화면으로 처리됐다. 과거 원본 이벤트와의 동일성은 확인할 수 없다. 예상된 네트워크 로그는 숨기지 않았다.
- Next typecheck, lint, Turbopack build 통과. 프로덕션 서버에서 공통 헤더 이동, 별점 4점, 예시 1·2, 연습 폼과 소개 복귀, 공유 본문과 noindex, 404 안내를 확인했다. 소개 페이지 세 너비에서 가로 넘침이 없었다. 정상 경로의 Chrome 오류 이벤트는 0건이고 만료 링크에서는 HTTP 404가 1건이었다. 관찰한 경로에서 hydration 오류는 없었다. 오류 경계의 강제 장애와 로딩 표시 시간은 미검증이다.
- 전체 마이그레이션은 보류한다. 소개 페이지 사전 생성과 공개 페이지의 서버 응답에는 이점이 있지만 개인 화면은 상호작용과 인증 비중이 높다. 서버 런타임 운영 비용, 쿠키와 Origin 계약, 사용자별 캐시 격리, 중복 요청 여부를 검증한 뒤 공개 영역부터 재평가한다.
