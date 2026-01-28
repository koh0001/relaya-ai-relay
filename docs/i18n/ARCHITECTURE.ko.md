[English](./ARCHITECTURE.en.md) | **한국어** | [日本語](./ARCHITECTURE.ja.md) | [中文](./ARCHITECTURE.zh.md)

---

# 아키텍처

## 구성요소
- **Web UI**: 채팅 입력, job 목록, 로그/디프 뷰어, 관리자 대시보드
- **Relay**(서버 호스트): 인증/정책, job 큐, 로그 스트리밍, 프로젝트/팀/에이전트 관리, (선택) Claude 오케스트레이션
- **Agent**(워커 호스트): 워크스페이스 샌드박스, 파일 작업, allowlist 커맨드, 로그 스트리밍, 동적 토큰 등록

## 흐름
1) Web UI가 job 생성(`POST /jobs`)
2) Relay가 정책 검증 후 Agent로 전달(WS)
3) Agent가 실행하며 로그 스트리밍
4) Relay가 결과(diff/exit code) 저장 후 UI에 제공

## 관리자 권한 체계
- **Master**: 전체 시스템 운영 (프로젝트/팀/에이전트 관리, 사용자 관리)
- **Admin**: 팀 레벨 관리 (팀원 초대, AI 설정)
- **Member**: 일반 사용자 (채팅, job 실행)

## 프로젝트 관리 (Master)
- 프로젝트 CRUD (이름, 설명, Git 저장소)
- 팀-프로젝트 연결
- 에이전트-프로젝트 배정
- 권한 설정 (허용 도구, Bash 명령어)

## 에이전트 관리 (Master)
- 연결된 에이전트 목록 조회
- 에이전트 상태 모니터링
- 원격 제어 (ping, kick)
- 팀 배정

## 토큰 자동 등록
에이전트가 첫 연결 시 자동으로 토큰을 릴레이 서버에 등록합니다.
- 에이전트: `relaya-agent` 실행 → 설정 마법사에서 토큰 자동 생성 → HTTP API로 토큰 등록
- 릴레이: TokenStore에 동적으로 토큰 추가 → WebSocket 연결 시 토큰 검증

## Claude API(선택)
권장 단계:
- 1단계: **plan(JSON)** + **summary(JSON)**
- 2단계: **patch(unified diff)** 자동화(엄격 검증 + 테스트 필수)
- 3단계: 재시도/워크플로우(최대 1회 재시도)

참고: [Extensibility](./EXTENSIBILITY.ko.md)
