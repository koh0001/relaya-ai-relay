#!/bin/bash
# Relaya Agent Setup Script
# 프로젝트 디렉토리를 지정하면 에이전트 설정을 자동 생성합니다

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Default values
RELAY_PORT=${RELAY_PORT:-4000}
AGENT_ID=${1:-"agent-$(date +%s)"}
PROJECT_DIR=${2:-$(pwd)}

# Get token from existing config or generate new one
CONFIG_FILE="apps/agent/agent.config.json"
if [ -f "$CONFIG_FILE" ]; then
    TOKEN=$(grep -o '"token": *"[^"]*"' "$CONFIG_FILE" | cut -d'"' -f4)
else
    TOKEN=$(openssl rand -hex 32 2>/dev/null || echo "default-agent-token")
fi

echo -e "${GREEN}🤖 Relaya Agent Setup${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "Agent ID:     ${YELLOW}$AGENT_ID${NC}"
echo -e "Project Dir:  ${YELLOW}$PROJECT_DIR${NC}"
echo -e "Relay Port:   ${YELLOW}$RELAY_PORT${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Check if project directory exists
if [ ! -d "$PROJECT_DIR" ]; then
    echo -e "${RED}Error: Project directory does not exist: $PROJECT_DIR${NC}"
    exit 1
fi

# Create package.json if missing
if [ ! -f "$PROJECT_DIR/package.json" ]; then
    echo -e "${YELLOW}Creating package.json in $PROJECT_DIR...${NC}"
    PROJ_NAME=$(basename "$PROJECT_DIR" | tr '[:upper:]' '[:lower:]' | tr ' ' '-')
    cat > "$PROJECT_DIR/package.json" << PKGJSON
{
  "name": "$PROJ_NAME",
  "version": "1.0.0",
  "private": true
}
PKGJSON
    echo -e "${GREEN}✓ package.json created${NC}"
fi

# Generate agent config
echo -e "${YELLOW}Generating agent.config.json...${NC}"
cat > "apps/agent/agent.config.json" << AGENTCFG
{
  "agentId": "$AGENT_ID",
  "relayUrl": "ws://localhost:$RELAY_PORT/ws/agent",
  "token": "$TOKEN",
  "workspaceRoot": "$PROJECT_DIR",
  "capabilities": ["execute", "read", "write"],
  "allowlist": {
    "echo": { "command": "echo", "args": [], "timeout": 30000 },
    "cat": { "command": "cat", "args": [], "timeout": 30000 },
    "type": { "command": "type", "args": [], "timeout": 30000 },
    "dir": { "command": "dir", "args": [], "timeout": 30000 },
    "ls": { "command": "ls", "args": [], "timeout": 30000 },
    "pwd": { "command": "pwd", "args": [], "timeout": 10000 },
    "tree": { "command": "tree", "args": [], "timeout": 60000 },
    "find": { "command": "find", "args": [], "timeout": 60000 },
    "git-status": { "command": "git", "args": ["status"], "timeout": 30000 },
    "git-log": { "command": "git", "args": ["log", "--oneline", "-20"], "timeout": 30000 },
    "build": { "command": "npm", "args": ["run", "build"], "timeout": 300000 },
    "test": { "command": "npm", "args": ["test"], "timeout": 300000 },
    "install": { "command": "npm", "args": ["install"], "timeout": 300000 }
  },
  "denylist": [".env", ".env.*", "**/*.key", "**/secrets/**"]
}
AGENTCFG

echo -e "${GREEN}✓ agent.config.json generated${NC}"
echo ""
echo -e "${GREEN}Setup complete!${NC} Run the agent with:"
echo -e "  ${YELLOW}pnpm agent:dev${NC}"
