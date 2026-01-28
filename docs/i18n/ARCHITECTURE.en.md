**English** | [한국어](./ARCHITECTURE.ko.md) | [日本語](./ARCHITECTURE.ja.md) | [中文](./ARCHITECTURE.zh.md)

---

# Architecture

## Components
- **Web UI**: chat input, job list, log/diff viewer, admin dashboard
- **Relay** (server host): auth/policy, job queue, log streaming, project/team/agent management, optional Claude orchestration
- **Agent** (worker host): workspace sandbox, file ops, allowlisted commands, streaming logs, dynamic token registration

## Core flow
1) Web UI creates a job (`POST /jobs`)
2) Relay validates policy, dispatches to Agent (WS)
3) Agent executes steps and streams logs
4) Relay stores results (diff/exit code) and serves them back to UI

## Role-Based Access
- **Master**: Full system operations (project/team/agent management, user management)
- **Admin**: Team-level management (team members, AI settings)
- **Member**: Standard user (chat, job execution)

## Project Management (Master)
- Project CRUD (name, description, Git repository)
- Team-Project linking
- Agent-Project assignment
- Permission settings (allowed tools, Bash commands)

## Agent Management (Master)
- Connected agents list
- Agent status monitoring
- Remote control (ping, kick)
- Team assignment

## Token Auto-Registration
Agents automatically register their tokens with the relay server on first connection:
- Agent: Run `relaya-agent` → Setup wizard auto-generates token → Register via HTTP API
- Relay: Add token to TokenStore dynamically → Verify on WebSocket connection

## Claude API (optional) in Relay
Recommended phases:
- Phase 1: **plan(JSON)** + **summary(JSON)**
- Phase 2: **patch(unified diff)** with strict validation + mandatory tests
- Phase 3: retry/workflow rules (1 retry max)

See also: [Extensibility](./EXTENSIBILITY.en.md)
