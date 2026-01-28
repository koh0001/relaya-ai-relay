# Module task breakdown (paste to Claude/Codex)


Common rules:
- Use Node.js (TypeScript preferred).
- Security-critical: allowlist-only commands, WORKSPACE_ROOT sandbox, denylist sensitive files, no arbitrary shell execution.
- Include error handling, timeouts, structured logs.
- Provide minimal runnable code skeletons + README for running locally (LAN first).


## Task A: packages/shared
- Define JSON schemas and TS types for:
  - Agent hello/auth
  - Job (db model)
  - Job messages: request/log/status/result/error
- Provide runtime validation (zod or ajv)

## Task B: apps/relay
- Implement:
  - auth (JWT) + rate limiting
  - agent WS gateway: track online/offline, heartbeat, one-job-at-a-time per agent
  - job creation endpoint + persistence + state machine
  - client WS: subscribe to job logs
  - audit logs
- Provide .env.example and local run steps

## Task C: apps/agent
- Implement:
  - connect to relay ws/agent with token
  - workspace sandbox utilities (resolve + prefix check)
  - denylist
  - apply_patch (unified diff) (optional in v1)
  - command allowlist runner (spawn shell:false)
  - streaming logs back to relay
- Provide agent.config.example.json and run steps

## Task D: apps/web
- Implement:
  - minimal login/token storage
  - create job form
  - job list + detail view
  - ws subscribe to logs (tail-follow)
- Provide mobile-first UI
