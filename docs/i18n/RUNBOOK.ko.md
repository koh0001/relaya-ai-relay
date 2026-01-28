[English](./RUNBOOK.en.md) | **한국어** | [日本語](./RUNBOOK.ja.md) | [中文](./RUNBOOK.zh.md)

---

# 런북(먼저 LAN)

## 1) Relay(Mac mini)
- 먼저 LAN에서 HTTP로 구동 확인
- 이후 HTTPS + 포트포워딩(443만) 적용

## 2) Agent(작업 PC)
- 설정:
  - `relayUrl`(WS)
  - `workspaceRoot`
  - `commandAllowlist`

## 3) Web UI
- API base URL을 Relay(LAN)로 설정

## 4) 검증
- 간단한 job(echo/test) 생성 후
  - 로그 스트리밍
  - 상태 success/fail 전환 확인
