**English** | [한국어](docs/i18n/README.ko.md) | [日本語](docs/i18n/README.ja.md) | [中文](docs/i18n/README.zh.md)

# Relaya (relaya-ai-relay)

HTTP/Web in, AI work out: a secure job relay with a LAN agent for remote dev tasks.

**Relaya** is a remote dev execution system:
- **Web UI** sends commands over HTTP/Web.
- **Relay** (server host) authenticates, queues jobs, streams logs, and can use **Claude API** to plan/patch/summarize.
- **Agent** (worker host) executes safely in a workspace sandbox with allowlisted commands.

## Docs
- Architecture: docs/i18n/ARCHITECTURE.en.md
- Runbook: docs/i18n/RUNBOOK.en.md
- Extensibility: docs/i18n/EXTENSIBILITY.en.md
- Security: docs/i18n/SECURITY.en.md
- Contributing: docs/i18n/CONTRIBUTING.en.md

## Layout (template)
- `apps/relay`  Relay server (Fastify/WS)
- `apps/agent`  LAN agent (sandbox + allowlist)
- `apps/web`    Web chat UI
- `packages/shared`  shared schemas/types
- `prompts/`    Claude/Codex prompt packs

## License
MIT
