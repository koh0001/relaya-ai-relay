[English](./SECURITY.en.md) | **한국어** | [日本語](./SECURITY.ja.md) | [中文](./SECURITY.zh.md)

---

# 보안

Relaya는 파일 수정/커맨드 실행이 가능하므로 기본적으로 고위험으로 운영해야 합니다.

## 필수 안전장치
- **allowlist 커맨드만** 실행(임의 쉘 금지)
- **WORKSPACE_ROOT 샌드박스**(경로 탈출 방지)
- 민감 파일 **denylist**(`.env`, 키/자격증명)
- 파일/패치/로그 크기 제한
- 외부 노출은 TLS(HTTPS) + 레이트리밋 + 감사로그
