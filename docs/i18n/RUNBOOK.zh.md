[English](./RUNBOOK.en.md) | [한국어](./RUNBOOK.ko.md) | [日本語](./RUNBOOK.ja.md) | **中文**

---

# 运行手册（先在局域网）

## 1) Relay（Mac mini）
- 先在局域网以 HTTP 跑通
- 再加 HTTPS + 端口转发（仅 443）

## 2) Agent（局域网PC）
- 配置：
  - `relayUrl`（WS）
  - `workspaceRoot`
  - `commandAllowlist`

## 3) Web UI
- API base URL 指向 Relay（局域网）

## 4) 验证
- 创建一个简单任务（echo/test）
  - 日志实时返回
  - 状态变为 success/fail
