
# DAYVIEW

> Make the ordinary matter.
>
> 나의 하루를 리뷰하다.

## 프로젝트 소개

음식, 장소, 영화에는 리뷰를 남기지만 정작 자신의 하루는 쉽게 잊어버린다는 생각에서 시작한 프로젝트입니다.

일상의 순간을 별점, 감정 태그, 사진과 짧은 글로 기록하고 돌아볼 수 있는 개인 리뷰 서비스입니다.

- 개발 기간: 2026.12.01 ~ 2026.12.14
- 프로젝트 유형: 개인 학습 프로젝트
- 개발 목적: UMC WEB 스터디 내용 복습 및 풀스택 개발 경험
- 현재 상태: 로컬 구현 및 테스트 완료, 배포 전

## 주요 기능

- 회원가입, 로그인, 회원정보 관리
- JWT 기반 인증 및 토큰 재발급
- 일상 리뷰 작성, 조회, 수정, 삭제
- 별점, 카테고리 및 감정 태그
- 사진 첨부 및 관리
- 리뷰 검색 및 필터링
- 캘린더 및 타임라인
- 리뷰별 공개 여부 설정 및 공유 링크
- 반응형 웹 인터페이스

## 기술 스택

| 구분 | 기술 |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| UI | Tailwind CSS |
| Routing | TanStack Router |
| State Management | Zustand, TanStack Query |
| Backend | Java 21, Spring Boot |
| Security | Spring Security, JWT |
| Database | MySQL 8.0, Spring Data JPA, JdbcTemplate |
| Test | JUnit, Mockito, JaCoCo |
| Tools | Git, GitHub, Swagger |

## 주요 기술

### 인증 및 상태 관리

- JWT 기반 사용자 인증
- Access Token 자동 재발급
- 동시 토큰 재발급 요청 처리
- 사용자별 서버 상태 및 캐시 관리

### 리뷰 및 이미지 관리

- 리뷰와 감정 태그의 관계형 데이터 관리
- 리뷰 및 사진 저장 과정의 트랜잭션 처리
- 이미지 검증 및 썸네일 처리
- 사용자별 데이터 접근 권한 관리

### 공개 및 비공개 설정

- 리뷰별 공개 여부 설정
- 공개 리뷰 공유 링크 제공
- 공개 설정 변경 시 기존 링크 무효화

## 프로젝트 구조

```text
dayview/
├── frontend/
├── backend/
├── database/
└── docs/
```

## 실행 방법

Frontend

```bash
cd frontend
pnpm install
pnpm dev
```

Backend 및 데이터베이스 설정은 각 디렉터리의 README를 참고해 주세요.

- [Frontend](./frontend/README.md)
- [Backend](./backend/README.md)
- [Database](./database/README.md)

## 테스트

로컬 및 격리 MySQL 환경의 검증 보고 기준입니다.

- Gradle 테스트 48건 통과
- HTTP 회귀 검증 126건 통과
- 이미지 및 공개 링크 접근 권한 검증
- 화면 크기별 반응형 UI 검증

## 개발 및 학습

UMC 스터디에서 학습한 React, API 연동, 상태 관리, 데이터베이스 및 인증을 하나의 서비스에 적용하기 위해 진행했습니다.

AI 개발 도구를 활용한 개인 학습 프로젝트이며, 서비스 기획과 기능 검토를 진행했습니다.

## Portfolio

[DAYVIEW 프로젝트 상세 보기](https://app.notion.com/p/435299e587b9812fa4c5e5db8e266b70)
