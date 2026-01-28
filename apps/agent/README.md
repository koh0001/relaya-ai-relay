# @relaya/agent

Secure LAN agent for executing allowlisted commands in a sandboxed workspace.

## Features

- **Sandbox Execution** - Path traversal prevention, denylist enforcement
- **Allowlist Commands** - Only pre-approved commands can execute
- **WebSocket Client** - Connects to relay server for job dispatch
- **Auto Reconnect** - Resilient connection handling

## Configuration

Copy `agent.config.example.json` to `agent.config.json`:

```json
{
  "agentId": "agent-001",
  "relayUrl": "ws://localhost:3000/ws/agent",
  "token": "your-secret-token",
  "workspaceRoot": "./workspace",
  "capabilities": ["shell", "file"],
  "allowlist": {
    "build": {
      "command": "npm",
      "args": ["run", "build"],
      "timeout": 300000
    },
    "test": {
      "command": "npm",
      "args": ["test"],
      "timeout": 120000
    }
  },
  "denylist": [
    ".env",
    ".env.*",
    "**/*.key",
    "**/secrets/**"
  ]
}
```

## Quick Start

```bash
# From root directory (one-click start)
pnpm agent:start

# Development mode
pnpm agent:dev
```

### Environment Variables

Environment variables override config file settings:

| Variable | Description |
|----------|-------------|
| `RELAY_URL` | WebSocket URL of relay server (e.g., `ws://localhost:8080/ws/agent`) |
| `AGENT_ID` | Override agent ID from config |
| `AGENT_TOKEN` | Override authentication token |
| `WORKSPACE_ROOT` | Override workspace directory |
| `CONFIG_PATH` | Path to config file (default: `./agent.config.json`) |

### Examples

```bash
# Connect to a different relay server
RELAY_URL=ws://192.168.1.100:8080/ws/agent pnpm agent:start

# Use custom agent ID
AGENT_ID=my-laptop-agent pnpm agent:dev

# Both options
RELAY_URL=ws://myserver:3000/ws/agent AGENT_ID=agent-02 pnpm agent:start
```

## Development

```bash
# Install dependencies
pnpm install

# Development mode
pnpm dev

# Run tests
pnpm test

# Build
pnpm build
```

## Architecture

```
src/
├── index.ts           # Agent entry point
├── client/
│   └── relay-client.ts    # WebSocket client
├── runner/
│   └── command-runner.ts  # Command execution
└── sandbox/
    └── path-utils.ts      # Path safety utilities
```

## Security

- Commands must be in the allowlist
- Files matching denylist patterns are blocked
- Path traversal attempts are rejected
- Workspace is sandboxed
