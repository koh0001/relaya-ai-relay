**English** | [한국어](./ARCHITECTURE.ko.md) | [日本語](./ARCHITECTURE.ja.md) | [中文](./ARCHITECTURE.zh.md)

---

# Architecture

## Components
- **Web UI**: chat input, job list, log/diff viewer
- **Relay** (server host): auth/policy, job queue, log streaming, optional Claude orchestration
- **Agent** (worker host): workspace sandbox, file ops, allowlisted commands, streaming logs

## Core flow
1) Web UI creates a job (`POST /jobs`)
2) Relay validates policy, dispatches to Agent (WS)
3) Agent executes steps and streams logs
4) Relay stores results (diff/exit code) and serves them back to UI

## Claude API (optional) in Relay
Recommended phases:
- Phase 1: **plan(JSON)** + **summary(JSON)**
- Phase 2: **patch(unified diff)** with strict validation + mandatory tests
- Phase 3: retry/workflow rules (1 retry max)

See also: [Extensibility](./EXTENSIBILITY.en.md)
