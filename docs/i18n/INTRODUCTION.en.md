# Introduction to Relaya

[English](INTRODUCTION.en.md) | [한국어](INTRODUCTION.ko.md) | [日本語](INTRODUCTION.ja.md) | [中文](INTRODUCTION.zh.md)

**HTTP/Web in, AI work out**

Relaya is a system that allows you to safely execute remote development tasks from a web browser.

---

## What is Relaya?

Relaya consists of three main components:

### 1. Web Interface (Web UI)
- Chat interface accessible from a web browser
- Enter commands and see results in real-time
- Dark/Light theme support
- Optimized for all screens: mobile, tablet, and PC

### 2. Relay Server
- User authentication and authorization management
- Command delivery and result collection
- Team and project management

### 3. Agent
- Executor that performs actual tasks
- Executes only allowed commands (security)
- Multiple agents can be connected

---

## How does it work?

```
User → Web Browser → Relay Server → Agent → Task Execution
         ↑                            ↓
         └──────── View Results ←─────┘
```

1. **User** enters a command in the web browser
2. **Relay Server** receives the command and delivers it to the appropriate agent
3. **Agent** executes the command and sends the result to the relay
4. **User** views the result in real-time through the web browser

---

## Key Features

### Security
- **Invite link** based user registration (prevents unauthorized access)
- **Master account** for overall system management
- **Allowed command list** to block dangerous commands
- External access blocked until initial setup is complete

### Team Collaboration
- Create and manage multiple teams
- Assign projects per team
- Assign agents per team
- Role-based access control

### AI Support (Optional)
- Claude AI integration available
- Perform tasks through natural language conversation
- Activate with API key configuration

---

## Getting Started

### Starting as Admin (Master)

1. **Start server**: Developer starts the server
2. **Initial access**: Access `http://localhost:5173` in web browser
3. **Default login**:
   - ID: `master`
   - Password: `relaya123`
4. **Change password**: Must change password on first login
5. **Setup complete**: External access is now available

### Joining as Regular User

1. **Receive invite link**: Get an invite link from the administrator
2. **Access link**: Click on the invite link
3. **Enter nickname**: Enter a nickname to use (2-20 characters)
4. **Join complete**: You can now use Relaya

---

## Screen Layout

### Chat Screen
- Enter commands or messages in the input field
- Send by clicking the send button or pressing Enter
- View responses in real-time

### Settings Screen
- **Theme change**: Select dark/light mode
- **Bot customization**: Change bot name and style
- **Admin features**: Create invite links, manage users (admin only)

### Admin Dashboard (Master only)
- **Agent management**: Monitor connected agents
- **Team management**: Create/edit/delete teams
- **Project management**: Create projects and set permissions
- **Invite management**: Create and manage invite links

---

## FAQ

### Q: I can't access from outside
- Check if you have changed the master account password
- External access is blocked for security until the password is changed

### Q: Invite link doesn't work
- Check if the link has expired
- Request a new invite link from the administrator

### Q: AI responses don't work
- Check if the API key is set in admin settings
- You can still use basic command mode without an API key

### Q: Commands don't execute
- Check if the command is in the allowed list
- Check if the agent is online

---

## Terminology

| Term | Description |
|------|-------------|
| **Master** | Highest admin account, has all permissions |
| **Admin** | User with team/project management permissions |
| **User** | Regular user, has command execution permissions |
| **Agent** | Worker program that executes commands |
| **Relay** | Server connecting users and agents |
| **Invite Link** | One-time/limited URL for new user registration |

---

## Support

- **GitHub Issues**: [Report issues and request features](https://github.com/koh0001/relaya-ai-relay/issues)

---

*This document is based on Relaya v1.0.*
