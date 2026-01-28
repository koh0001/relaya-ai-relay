# @relaya/shared

Shared Zod schemas and TypeScript types for Relaya.

## Installation

```bash
pnpm add @relaya/shared
```

## Schemas

### Agent Schemas

```typescript
import { AgentHelloSchema, AgentInfoSchema } from '@relaya/shared'

// Agent authentication
const hello = AgentHelloSchema.parse({
  agentId: 'agent-001',
  token: 'secret',
  capabilities: ['shell', 'file']
})

// Agent info
const info = AgentInfoSchema.parse({
  agentId: 'agent-001',
  status: 'online',
  capabilities: ['shell']
})
```

### Job Schemas

```typescript
import { JobSchema, CreateJobRequestSchema, JobStatusEnum } from '@relaya/shared'

// Create job request
const request = CreateJobRequestSchema.parse({
  agentId: 'agent-001',
  projectId: 'my-project',
  commandId: 'build'
})

// Job status
type Status = z.infer<typeof JobStatusEnum>
// 'pending' | 'running' | 'succeeded' | 'failed' | 'cancelled'
```

### WebSocket Messages

```typescript
import { WsMessageSchema, parseWsMessage } from '@relaya/shared'

// Parse incoming message
const result = parseWsMessage(rawString)
if (result.success) {
  switch (result.data.type) {
    case 'job_request': // ...
    case 'log': // ...
    case 'job_status': // ...
    case 'job_result': // ...
  }
}
```

## Development

```bash
pnpm install
pnpm build
pnpm test
```

## Exports

| Export | Description |
|--------|-------------|
| `AgentHelloSchema` | Agent authentication message |
| `AgentInfoSchema` | Agent status info |
| `JobSchema` | Complete job object |
| `CreateJobRequestSchema` | Job creation request |
| `JobStatusEnum` | Job status enum |
| `WsMessageSchema` | WebSocket message union |
| `parseWsMessage` | Safe message parser |
