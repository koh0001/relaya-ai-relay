[English](./ARCHITECTURE.en.md) | **한국어** | [日本語](./ARCHITECTURE.ja.md) | [中文](./ARCHITECTURE.zh.md)

---

# 아키텍처

## 구성요소
- **Web UI**: 채팅 입력, job 목록, 로그/디프 뷰어
- **Relay**(Mac mini): 인증/정책, job 큐, 로그 스트리밍, (선택) Claude 오케스트레이션
- **Agent**(LAN PC): 워크스페이스 샌드박스, 파일 작업, allowlist 커맨드, 로그 스트리밍

## 흐름
1) Web UI가 job 생성(`POST /jobs`)
2) Relay가 정책 검증 후 Agent로 전달(WS)
3) Agent가 실행하며 로그 스트리밍
4) Relay가 결과(diff/exit code) 저장 후 UI에 제공

## Claude API(선택)
권장 단계:
- 1단계: **plan(JSON)** + **summary(JSON)**
- 2단계: **patch(unified diff)** 자동화(엄격 검증 + 테스트 필수)
- 3단계: 재시도/워크플로우(최대 1회 재시도)

참고: [Extensibility](./EXTENSIBILITY.ko.md)
