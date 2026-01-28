# @relaya/relay

Relay server for job orchestration and agent management.

## Features

- **REST API** - Job creation, status queries, agent listing
- **WebSocket Gateway** - Real-time agent communication
- **Job Store** - In-memory job queue with status tracking
- **Agent Registry** - Connected agent management

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/agents` | List online agents |
| GET | `/agents/:id` | Get agent info |
| POST | `/jobs` | Create a new job |
| GET | `/jobs` | List all jobs |
| GET | `/jobs/:id` | Get job status |
| WS | `/ws/agent` | Agent WebSocket |

## Configuration

Create `.env` from `.env.example`:

```env
PORT=3000
HOST=0.0.0.0
AGENT_TOKEN=your-secret-token
WORKSPACE_ROOT=./workspace
```

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | HTTP server port |
| `HOST` | `0.0.0.0` | HTTP server host |
| `AGENT_TOKEN` | - | Secret token for agent authentication |
| `ANTHROPIC_API_KEY` | - | Anthropic API key (optional, can be set via UI) |

### Running with Custom Port

```bash
# From root directory
PORT=8080 pnpm relay:dev

# Or directly in apps/relay
PORT=8080 pnpm dev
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
├── index.ts           # Fastify server entry
├── routes/
│   ├── agents.ts      # Agent API routes
│   └── jobs.ts        # Job API routes
├── store/
│   ├── agent-registry.ts  # Agent connection tracking
│   └── job-store.ts       # Job queue management
└── ws/
    └── agent-gateway.ts   # WebSocket handler
```
