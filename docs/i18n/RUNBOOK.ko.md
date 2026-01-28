[English](./RUNBOOK.en.md) | **한국어** | [日本語](./RUNBOOK.ja.md) | [中文](./RUNBOOK.zh.md)

---

# 런북(먼저 LAN)

## 1) Relay(서버 호스트)
- 먼저 LAN에서 HTTP로 구동 확인
- 이후 HTTPS + 포트포워딩(443만) 적용
- 환경변수:
  - `PORT`: 서버 포트 (기본: 3000)
  - `HOST`: 바인딩 주소 (기본: 0.0.0.0)
  - `AGENT_TOKEN`: 초기 에이전트 토큰 (쉼표로 구분)

## 2) Agent(워커 호스트)
- 설정 마법사 실행: `relaya-agent`
- 자동 설정:
  - `agentId`: 에이전트 식별자
  - `relayUrl`: 릴레이 서버 WebSocket URL
  - `token`: 자동 생성 및 릴레이 서버에 등록
- 수동 설정 (config.json):
  - `workspaceRoot`: 작업 디렉토리
  - `commandAllowlist`: 허용 명령어 목록
- 다국어 지원: `LANG` 환경변수로 언어 설정 (en, ko, ja)

## 3) Web UI
- API base URL을 Relay(LAN)로 설정

## 4) 초기 설정
- localhost에서 `/setup` 접속
- setup key로 master 계정 생성
- 관리자 대시보드 접속

## 5) 프로젝트 관리 (Master)
- 관리자 대시보드 > 프로젝트 탭
- 새 프로젝트 생성:
  - 이름, 설명
  - Git URL 및 브랜치
  - 팀 배정
  - 에이전트 배정
  - 권한 설정 (허용 도구, Bash 명령어)

## 6) 에이전트 모니터링 (Master)
- 관리자 대시보드 > 에이전트 탭
- 연결된 에이전트 목록 확인
- 상태: 온라인/오프라인
- 원격 제어:
  - Ping: 응답 시간 측정
  - Kick: 강제 연결 해제

## 7) 검증
- 간단한 job(echo/test) 생성 후
  - 로그 스트리밍
  - 상태 success/fail 전환 확인
- 에이전트 연결 확인:
  - 관리자 대시보드에서 에이전트 목록 확인
  - ping 테스트
