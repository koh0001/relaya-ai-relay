# Relaya Onboarding Guide

[English](ONBOARDING.en.md) | [한국어](ONBOARDING.ko.md) | [日本語](ONBOARDING.ja.md) | [中文](ONBOARDING.zh.md)

A step-by-step guide for new users and administrators.

---

## Admin (Master) Onboarding

### Step 1: Start the Server

Start the server in your development environment:

```bash
# Install dependencies
pnpm install

# Build
pnpm build

# Start relay server (Terminal 1)
pnpm --filter relay dev

# Start web UI (Terminal 2)
pnpm --filter web dev
```

### Step 2: Initial Access and Login

1. Access **http://localhost:5173** in your web browser
2. Login with default account:
   - ID: `master`
   - Password: `relaya123`

### Step 3: Change Password (Required)

> ⚠️ **Important**: You must change your password for security.
> External access is blocked until the password is changed.

1. After login, the password change screen appears
2. Enter new account information:
   - **New ID**: 4 characters or more
   - **New Password**: 8 characters or more
   - **Nickname**: Display name

### Step 4: Create Team

1. Click **⚙️ Settings** at the bottom left
2. Select **Admin Dashboard** tab
3. Click **+ Create Team** in the **Team Management** section
4. Enter team name and description

### Step 5: Invite Users

1. **Admin Dashboard** → **Management** tab
2. In **Create New Invite Link** section:
   - Select expiration period (1 day ~ unlimited)
   - Select maximum uses
3. Click **+ Create Invite Link**
4. Copy the generated link and share with users

### Step 6: AI Setup (Optional)

To enable Claude AI responses:

1. **Admin Dashboard** → **Management** tab
2. Enter API key in **AI Settings** section
3. You can get an API key from [Anthropic Console](https://console.anthropic.com/)

---

## Regular User Onboarding

### Step 1: Receive Invite Link

Receive an invite link from the administrator.
Example: `https://your-domain.com/join/abc123xyz`

### Step 2: Access the Link

1. Open the received invite link in your browser
2. The link validity is automatically verified

### Step 3: Enter Nickname

1. Enter a **nickname** to use (2-20 characters)
2. Emojis allowed (e.g., 🚀Developer, Designer✨)
3. Click **Join** button

### Step 4: Get Started

Registration complete! You can now use Relaya.

---

## Screen Usage Guide

### Chat Screen

Enter commands and view execution results on the main screen.

**Basic Usage:**
1. Enter message or command in the input field at the bottom
2. Press **Enter** key or click **Send button**
3. Responses are displayed in real-time

**AI Mode (if enabled):**
- Natural language conversation possible
- Requests like "show file list" work

**Command Mode (default):**
- Only allowed commands can be executed
- Check command list in project settings

### Settings Screen

Access by clicking the **⚙️** icon at the top right.

**Bot Settings:**
- Theme change (Dark/Light/System)
- Bot name and style customization
- Avatar selection

**Admin Features (admin only):**
- Create and manage invite links
- User list and permission management
- AI API key settings

### Admin Dashboard (Master only)

Select **Admin Dashboard** tab from the settings screen.

**Agents Tab:**
- Check connected agent status
- Agent ping/kick
- Agent-team assignment

**Teams Tab:**
- Create/edit/delete teams
- Team member management

**Projects Tab:**
- Create projects and set permissions
- Manage allowed command list

**Tokens Tab:**
- Agent connection token management
- Create/revoke tokens

---

## Connecting Agents (Advanced)

Agents are workers that execute actual commands.

### Agent Setup

```bash
# In apps/agent directory
cd apps/agent

# Create config file
cp agent.config.example.json agent.config.json
```

### Modify Config File

```json
{
  "relayUrl": "ws://localhost:3000/ws/agent",
  "token": "your-agent-token",
  "agentId": "my-agent-001"
}
```

### Start Agent

```bash
pnpm --filter agent dev
```

### Issue Token

1. Admin Dashboard → **Tokens** tab
2. Click **+ Create Token**
3. Enter the generated token in `agent.config.json`

---

## Troubleshooting

### Can't login
- Check ID/password
- Check Caps Lock
- Contact administrator

### Can't access from outside
- Check if master password has been changed
- Check server CORS settings
- Check firewall settings

### Invite link doesn't work
- Check if link is expired
- Check if usage limit is exceeded
- Request new link from administrator

### Commands don't execute
- Check if agent is online
- Check if command is in allowed list
- Check project permissions

### AI doesn't respond
- Check if AI API key is set
- Check API key balance/limit
- Check network connection

---

## Keyboard Shortcuts

| Shortcut | Function |
|----------|----------|
| `Enter` | Send message |
| `Shift + Enter` | New line |
| `Esc` | Cancel input |

---

## Next Steps

- [Introduction to Relaya](INTRODUCTION.en.md) - System overview
- [README](../../README.md) - Technical documentation
- [GitHub Issues](https://github.com/koh0001/relaya-ai-relay/issues) - Report issues

---

*This guide is based on Relaya v1.0. Some content may differ in newer versions.*
