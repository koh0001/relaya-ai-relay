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
