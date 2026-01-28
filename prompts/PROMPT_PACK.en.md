# Relaya (relaya-ai-relay) — Prompt Pack (English)


Common rules:
- Use Node.js (TypeScript preferred).
- Security-critical: allowlist-only commands, WORKSPACE_ROOT sandbox, denylist sensitive files, no arbitrary shell execution.
- Include error handling, timeouts, structured logs.
- Provide minimal runnable code skeletons + README for running locally (LAN first).


## Deliverables
Generate a monorepo skeleton with:
- apps/relay (Fastify + WS, auth, job queue, streaming logs)
- apps/agent (WS client, sandboxed fs ops, allowlisted command runner, streaming logs)
- apps/web (simple chat UI: create job, show logs)
- packages/shared (schemas/types)

## Relay requirements
- REST: POST /jobs, GET /jobs/:id, GET /agents
- WS: /ws (clients subscribe to job logs) and /ws/agent (agent connection)
- Storage: SQLite or file-based for MVP
- Policy enforcement:
  - validate agentId/projectId
  - allowlist commandId only
  - limit job concurrency per agent (default 1)
- Optional Claude API modules:
  - plan(JSON) + summary(JSON) first
  - patch(unified diff) later (strict validation)

## Agent requirements
- Enforce WORKSPACE_ROOT sandbox
- Denylist sensitive files (.env, keys)
- Command runner:
  - spawn with shell:false
  - allowlist by commandId
  - per-command timeout
- Stream stdout/stderr to Relay

## Web UI requirements
- Minimal login (token) + job creation + live log view (WS)
- Mobile-first layout

## Include
- .env.example files
- basic unit tests for path traversal prevention and allowlist enforcement
