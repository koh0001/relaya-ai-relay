[English](./EXTENSIBILITY.en.md) | **한국어** | [日本語](./EXTENSIBILITY.ja.md) | [中文](./EXTENSIBILITY.zh.md)

---

# 확장성(미래 로드맵)

## 목표
- Unity/Android/Web 등 프로젝트 타입을 하드코딩 없이 확장
- 여러 Agent(여러 PC) 지원 및 라우팅
- 새로운 “도구”(파일 작업/테스트 커맨드)를 안전하게 추가

## 확장 포인트
### 1) 프로젝트 어댑터(프리셋)
- workspaceRoot
- denylist 규칙
- allowlist commandId
- 기본 컨텍스트 경로(플래닝용)

### 2) allowlist 커맨드 레지스트리
- commandId → 실행 템플릿은 Agent가 소유
- Relay는 commandId만 참조(실행 파일/인자 직접 지정 금지)

### 3) 이벤트/웹훅 레이어
- job.created / started / succeeded / failed 이벤트 발행
- Moltbot/알림/대시보드 연동의 기반

### 4) (선택) PR 워크플로우
- 패치 생성 → PR 생성(후기 단계)

### 5) (후기) RBAC/멀티테넌시
- 사용자 역할, 프로젝트별 권한
- 감사로그 보관 정책

## Bot 연동(Moltbot) 방향
- 봇은 Relay API만 호출(create job / status)
- 결과는 요약 + jobId 링크
- 상세 로그/디프는 Relaya Web UI에서 확인
