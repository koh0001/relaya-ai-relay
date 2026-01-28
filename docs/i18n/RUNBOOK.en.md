**English** | [한국어](./RUNBOOK.ko.md) | [日本語](./RUNBOOK.ja.md) | [中文](./RUNBOOK.zh.md)

---

# Runbook (LAN first)

## Step 1: Relay (server host)
- Start Relay on LAN (HTTP) first.
- Put HTTPS + port forwarding later (443 only).

## Step 2: Agent (worker host)
- Configure:
  - `relayUrl` (WS)
  - `workspaceRoot`
  - `commandAllowlist`

## Step 3: Web UI
- Point API base URL to Relay (LAN).

## Step 4: Verify
- Create a simple job (echo/test) and confirm:
  - logs stream
  - status moves to success/fail
