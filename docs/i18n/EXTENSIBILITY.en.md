**English** | [한국어](./EXTENSIBILITY.ko.md) | [日本語](./EXTENSIBILITY.ja.md) | [中文](./EXTENSIBILITY.zh.md)

---

# Extensibility

## Goals
- Support multiple projects (Unity/Android/Web) without hardcoding.
- Support multiple agents (LAN PCs) and routing.
- Add new “tools” (file ops, test commands) safely.

## Recommended extension points
### 1) Project adapters (presets)
Define per-project presets:
- workspaceRoot
- denylist rules
- allowlist commandIds
- default context paths (for planning)

### 2) Command allowlist registry
Register commandId → executable template on the Agent.
Relay can reference commandId but must not override executable details.

### 3) Event/webhook layer
Emit events for:
- job.created / job.started / job.succeeded / job.failed
Use this later to integrate chat bots (e.g., Moltbot), CI dashboards, notifications.

### 4) Optional SCM workflow
Add optional “PR mode”:
- generate patch
- open PR (later; keep out of MVP)

### 5) Multi-tenant / RBAC (later)
- user roles, per-project permissions
- audit log retention policies

## Bot integration later (Moltbot)
Recommended pattern:
- Bot calls Relay API (create job / get status)
- Bot returns short summary + jobId link
- Logs/diff stay in Relaya Web UI
