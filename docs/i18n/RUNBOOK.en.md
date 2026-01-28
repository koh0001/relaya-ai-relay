**English** | [한국어](./RUNBOOK.ko.md) | [日本語](./RUNBOOK.ja.md) | [中文](./RUNBOOK.zh.md)

---

# Runbook (LAN first)

## Step 1: Relay (server host)
- Start Relay on LAN (HTTP) first.
- Put HTTPS + port forwarding later (443 only).
- Environment variables:
  - `PORT`: Server port (default: 3000)
  - `HOST`: Bind address (default: 0.0.0.0)
  - `AGENT_TOKEN`: Initial agent tokens (comma-separated)

## Step 2: Agent (worker host)
- Run setup wizard: `relaya-agent`
- Auto-configured:
  - `agentId`: Agent identifier
  - `relayUrl`: Relay server WebSocket URL
  - `token`: Auto-generated and registered with relay
- Manual config (config.json):
  - `workspaceRoot`: Working directory
  - `commandAllowlist`: Allowed commands
- i18n: Set `LANG` environment variable (en, ko, ja)

## Step 3: Web UI
- Point API base URL to Relay (LAN).

## Step 4: Initial Setup
- Access `/setup` from localhost
- Create master account with setup key
- Access admin dashboard

## Step 5: Project Management (Master)
- Admin Dashboard > Projects tab
- Create new project:
  - Name, description
  - Git URL and branch
  - Team assignment
  - Agent assignment
  - Permissions (allowed tools, Bash commands)

## Step 6: Agent Monitoring (Master)
- Admin Dashboard > Agents tab
- View connected agents list
- Status: online/offline
- Remote control:
  - Ping: Measure response time
  - Kick: Force disconnect

## Step 7: Verify
- Create a simple job (echo/test) and confirm:
  - logs stream
  - status moves to success/fail
- Verify agent connection:
  - Check agent list in admin dashboard
  - Test ping
