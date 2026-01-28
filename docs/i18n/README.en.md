**English** | [한국어](./README.ko.md) | [日本語](./README.ja.md) | [中文](./README.zh.md)

---

<div align="center">
  <h1>🚀 Relaya</h1>
  <p><strong>AI-Powered Remote Development Assistant</strong></p>
  <p>Send commands from your browser, let AI orchestrate, and agents execute securely.</p>
</div>

---

## ✨ What is Relaya?

Relaya is a secure job relay system that connects your browser to local development agents. Think of it as a bridge between you and your development environment, enhanced with AI capabilities.

**Key Features:**
- 💬 **Chat Interface** - Natural conversation with AI assistant
- 🤖 **Agent System** - Secure execution on local machines
- 🎛️ **Admin Dashboard** - Manage users, teams, and projects
- 🔐 **Role-Based Access** - Master, Admin, Member roles
- 🌐 **Multi-language** - Korean, English, Japanese, Chinese

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- pnpm 8+

### 1. Clone and Install

```bash
git clone https://github.com/koh0001/relaya-ai-relay.git
cd relaya-ai-relay
pnpm install
```

### 2. Start the Relay Server

```bash
pnpm --filter relay dev
```

### 3. Start the Web App

```bash
pnpm --filter web dev
```

### 4. Open in Browser

Navigate to `http://localhost:5173`

---

## 📱 User Guide

### First Time Setup

When you first open Relaya, you'll see the Master Login page:

![Master Login](../images/en/01-master-login.png)

1. **Create Master Account** (localhost only)
   - Enter your desired username and password
   - This account has full administrative privileges

### Chat Interface

The main chat screen is where you interact with the AI assistant:

![Chat Screen](../images/en/02-chat-screen.png)

**Features:**
- 💬 Chat with AI assistant
- 🔄 Select target agent for commands
- ⚙️ Access settings

### Agent Selector

Click the agent dropdown to select which agent executes your commands:

- **Auto** - Automatically selects online agent from your team
- **Specific Agent** - Choose a particular agent

### Admin Dashboard

Access comprehensive management tools:

![Admin Dashboard](../images/en/03-admin-dashboard.png)

**Sections:**
- **Overview** - System status at a glance
- **Agents** - Monitor and manage connected agents
- **Projects** - Create and configure projects
- **Users** - Manage user accounts
- **Invites** - Generate invitation links
- **AI Settings** - Configure Claude API

### Agent Management

![Agent Management](../images/en/04-agent-management.png)

- View online/offline agents
- Ping agents to check connectivity
- Assign agents to teams

### Project Management

![Project Management](../images/en/05-project-management.png)

- Create new projects
- Link Git repositories
- Configure allowed commands

### Bot Customization

![Settings](../images/en/06-settings.png)

- Choose from preset bot personalities
- Create custom bot with your own style
- Customize avatar, name, and greeting

---

## 🔧 Configuration

### Environment Variables

Create `.env` file in `apps/relay/`:

```env
# Server port
PORT=3000

# Claude API (optional)
ANTHROPIC_API_KEY=sk-ant-...
```

### Agent Configuration

Create `agent.config.json` in `apps/agent/`:

```json
{
  "relayUrl": "ws://localhost:3000",
  "agentId": "my-agent",
  "secret": "your-secret-key"
}
```

---

## 📖 More Documentation

- [Architecture](./ARCHITECTURE.en.md) - System design details
- [Extensibility](./EXTENSIBILITY.en.md) - How to extend Relaya
- [Security](./SECURITY.en.md) - Security considerations
- [Contributing](./CONTRIBUTING.en.md) - How to contribute

---

## 🤝 Support

- **Issues**: [GitHub Issues](https://github.com/koh0001/relaya-ai-relay/issues)
- **Discussions**: [GitHub Discussions](https://github.com/koh0001/relaya-ai-relay/discussions)

---

<div align="center">
  <p>Made with ❤️ by the Relaya Team</p>
</div>
