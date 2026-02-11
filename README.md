**English** | [한국어](docs/i18n/README.ko.md) | [日本語](docs/i18n/README.ja.md) | [中文](docs/i18n/README.zh.md)

<div align="center">

# Relaya

**HTTP/Web in, AI work out**

A secure job relay with a LAN agent for remote dev tasks.

[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3+-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![pnpm](https://img.shields.io/badge/pnpm-workspace-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![License: CC BY-NC 4.0](https://img.shields.io/badge/License-CC%20BY--NC%204.0-lightgrey.svg)](LICENSE)

</div>

---

## Overview

**Relaya** is a remote dev execution system:

- **Web UI** - Kawaii chat interface for sending commands with dark/light theme support
- **Relay** - Server that authenticates, queues jobs, streams logs (Fastify + WebSocket)
- **Agent** - Worker that executes safely in a sandbox with allowlisted commands
- **Admin Dashboard** - Professional control center for managing teams, projects, and agents

```
┌─────────────┐     HTTP/WS      ┌─────────────┐      WS       ┌─────────────┐
│   Web UI    │ ───────────────▶ │    Relay    │ ────────────▶ │    Agent    │
│  (React)    │ ◀─────────────── │  (Fastify)  │ ◀──────────── │  (Sandbox)  │
└─────────────┘    logs/status   └─────────────┘   job/result  └─────────────┘
```

## Features

### Authentication & Security
- **Master Account System** - Secure admin authentication with forced password change on first login
- **Default Credentials** - Initial master account (`master` / `relaya123`) requires password change
- **Internal Network Protection** - External access blocked until master setup is complete
- **Invite System** - Create user or admin invite links with expiration dates
- **JWT-based Auth** - Secure token-based authentication for all roles

### User Interface
- **Responsive Layout** - Dynamic container widths using CSS `clamp()` for all screen sizes
- **Dark/Light Theme** - System preference detection with manual toggle
- **Kawaii Chat Design** - Soft pastel theme with playful animations
- **Admin Dashboard** - Professional dark theme with depth and hierarchy

### Team & Project Management
- **Multi-team Support** - Create and manage multiple teams
- **Project Assignment** - Assign projects to teams with permission controls
- **Agent Management** - Monitor agent status, assign to teams, ping/kick functionality

## Quick Start

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Build All Packages
```bash
pnpm build
```

### 3. Start Services

```bash
# Terminal 1: Relay server
pnpm --filter relay dev

# Terminal 2: Agent (optional)
pnpm --filter agent dev

# Terminal 3: Web UI
pnpm --filter web dev
```

### 4. Initial Setup

1. Open http://localhost:5173
2. Login with default credentials: `master` / `relaya123`
3. You will be prompted to change your password (required)
4. After password change, you'll have full access to the system

## Project Structure

```
relaya-ai-relay/
├── apps/
│   ├── relay/        # Fastify server + WebSocket gateway
│   │   ├── src/
│   │   │   ├── routes/       # API endpoints
│   │   │   ├── store/        # Data persistence
│   │   │   ├── middleware/   # Auth & security
│   │   │   └── ws/           # WebSocket handlers
│   │   └── data/             # Runtime data (gitignored)
│   ├── agent/        # Sandbox executor with allowlist
│   └── web/          # React 18 chat UI
│       └── src/
│           ├── components/   # UI components
│           ├── context/      # React contexts (Theme, Bot, Toast)
│           ├── hooks/        # Custom hooks
│           ├── pages/        # Page components
│           └── styles/       # Global CSS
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
| **Styling** | CSS with design tokens |

## Configuration

### Environment Variables

Create `.env` file in `apps/relay/`:

```env
PORT=3000
HOST=0.0.0.0
DATA_DIR=./data
AGENT_TOKEN=your-agent-token
CORS_ORIGINS=http://localhost:5173
ADMIN_API_KEY=your-admin-key
WEB_BASE_URL=http://localhost:5173
```

### Theming

The app supports light and dark themes:

- **System Default**: Follows OS preference
- **Manual Toggle**: Available in settings page
- **Persistent**: Theme preference saved to localStorage

CSS variables are defined in `apps/web/src/styles/global.css`:

```css
:root {
  /* Light theme variables */
}

[data-theme="dark"] {
  /* Dark theme variables */
}
```

## API Endpoints

### Public Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/master/status` | Check master setup status |
| POST | `/master/login` | Master login |
| POST | `/master/register` | Register master (localhost only) |
| POST | `/master/change-password` | Change master password |
| GET | `/invites/:code` | Validate invite code |
| POST | `/auth/join` | Join with invite code |

### Protected Endpoints (Require Auth)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/agents` | List online agents |
| GET | `/user/agents` | Get user's team agents |
| POST | `/jobs` | Create a new job |
| GET | `/jobs` | List all jobs |
| GET | `/jobs/:id` | Get job status |
| GET | `/teams` | List user's teams |
| POST | `/admin/invites` | Create invite link |

### WebSocket Endpoints

| Endpoint | Description |
|----------|-------------|
| `/ws/agent` | Agent connection |

## Development

```bash
# Run tests
pnpm test

# Development mode (all packages)
pnpm dev

# Build for production
pnpm build

# Lint check
pnpm lint
```

## Documentation

- [Architecture](docs/i18n/ARCHITECTURE.en.md)
- [Runbook](docs/i18n/RUNBOOK.en.md)
- [Extensibility](docs/i18n/EXTENSIBILITY.en.md)
- [Security](docs/i18n/SECURITY.en.md)
- [Contributing](docs/i18n/CONTRIBUTING.en.md)

## Security Notes

- Default master password must be changed on first login
- External access is blocked until master setup is complete (internal network/VPN only)
- Sensitive files are gitignored: `.env`, `data/`, `agent.config.json`
- Agent commands are allowlisted to prevent arbitrary execution

## License

**CC BY-NC 4.0** (Creative Commons Attribution-NonCommercial 4.0)

- Free for personal and non-commercial use
- Commercial use requires separate license
- Contact: [GitHub Issues](https://github.com/koh001/relaya-ai-relay/issues)

© 2024-2026 Kim Ock Hyun (koh0001)

---

<div align="center">

**Built with [Claude Code](https://claude.ai/claude-code)**

*Developed using AI-assisted pair programming*

</div>
