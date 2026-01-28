**English** | [한국어](docs/i18n/README.ko.md) | [日本語](docs/i18n/README.ja.md) | [中文](docs/i18n/README.zh.md)

<div align="center">

# Relaya

**HTTP/Web in, AI work out**

A secure job relay with a LAN agent for remote dev tasks.

[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3+-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![pnpm](https://img.shields.io/badge/pnpm-workspace-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

</div>

---

## Overview

**Relaya** is a remote dev execution system:

- **Web UI** - Kawaii chat interface for sending commands
- **Relay** - Server that authenticates, queues jobs, streams logs (Fastify + WebSocket)
- **Agent** - Worker that executes safely in a sandbox with allowlisted commands

```
┌─────────────┐     HTTP/WS      ┌─────────────┐      WS       ┌─────────────┐
│   Web UI    │ ───────────────▶ │    Relay    │ ────────────▶ │    Agent    │
│  (React)    │ ◀─────────────── │  (Fastify)  │ ◀──────────── │  (Sandbox)  │
└─────────────┘    logs/status   └─────────────┘   job/result  └─────────────┘
```

## Quick Start

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run integration test setup
pwsh scripts/test-integration.ps1  # Windows
./scripts/test-integration.sh      # Unix

# Start services (in separate terminals)
cd apps/relay && pnpm dev   # Terminal 1: Relay server
cd apps/agent && pnpm dev   # Terminal 2: Agent
cd apps/web && pnpm dev     # Terminal 3: Web UI
```

## Project Structure

```
relaya-ai-relay/
├── apps/
│   ├── relay/        # Fastify server + WebSocket gateway
│   ├── agent/        # Sandbox executor with allowlist
│   └── web/          # React 18 chat UI (Kawaii theme)
├── packages/
│   └── shared/       # Zod schemas & TypeScript types
└── scripts/          # Integration test scripts
```

## Tech Stack

| Component | Technology |
|-----------|------------|
| **Monorepo** | pnpm workspaces |
| **Language** | TypeScript 5.3+ |
| **Relay Server** | Fastify 4 + @fastify/websocket |
| **Agent** | Node.js + child_process |
| **Web UI** | React 18 + Vite 5 |
| **Validation** | Zod |
| **Testing** | Vitest |

## Documentation

- [Architecture](docs/i18n/ARCHITECTURE.en.md)
- [Runbook](docs/i18n/RUNBOOK.en.md)
- [Extensibility](docs/i18n/EXTENSIBILITY.en.md)
- [Security](docs/i18n/SECURITY.en.md)
- [Contributing](docs/i18n/CONTRIBUTING.en.md)

## Development

```bash
# Run tests
pnpm test

# Development mode (all packages)
pnpm dev

# Build for production
pnpm build
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/agents` | List online agents |
| GET | `/agents/:id` | Get agent info |
| POST | `/jobs` | Create a new job |
| GET | `/jobs` | List all jobs |
| GET | `/jobs/:id` | Get job status |
| WS | `/ws/agent` | Agent WebSocket connection |

## License

MIT

---

<div align="center">

**Built with [Claude Code](https://claude.ai/claude-code)**

*Developed using AI-assisted pair programming*

</div>
