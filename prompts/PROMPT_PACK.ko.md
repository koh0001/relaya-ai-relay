# Relaya (relaya-ai-relay) — 프롬프트 팩(한국어)


공통 규칙:
- Node.js(Typescript 선호)
- 보안 필수: allowlist 커맨드만, WORKSPACE_ROOT 샌드박스, 민감 파일 denylist, 임의 쉘 실행 금지
- 에러 처리/타임아웃/구조화 로그 포함
- LAN에서 먼저 실행 가능한 최소 스켈레톤 + 실행 README 포함


## 산출물
모노레포 스켈레톤 생성:
- apps/relay (Fastify + WS, 인증, job 큐, 로그 스트리밍)
- apps/agent (WS 연결, 샌드박스 fs, allowlist 커맨드 실행, 로그 스트리밍)
- apps/web (채팅 UI: job 생성, 로그 표시)
- packages/shared (스키마/타입)

## Relay 요구사항
- REST: POST /jobs, GET /jobs/:id, GET /agents
- WS: /ws(클라이언트 로그 구독), /ws/agent(에이전트 연결)
- 저장소: MVP는 SQLite 또는 파일 기반
- 정책:
  - agentId/projectId 검증
  - allowlist commandId만 실행
  - 에이전트당 동시 job 1개(기본)
- (선택) Claude API:
  - 1단계: plan(JSON) + summary(JSON)
  - 2단계: patch(unified diff) 자동화(엄격 검증)

## Agent 요구사항
- WORKSPACE_ROOT 하위만 접근
- `.env`/키 파일 denylist
- 커맨드 실행:
  - spawn + shell:false
  - commandId allowlist
  - 타임아웃
- stdout/stderr를 Relay로 스트리밍

## Web UI 요구사항
- 최소 로그인(토큰) + job 생성 + 실시간 로그(WS)
- 모바일 우선 레이아웃

## 포함
- .env.example
- path traversal/allowlist 테스트(핵심 로직)
