#!/bin/bash
# Relaya Agent Quick Start Script
# 이 스크립트를 작업 디렉토리에 복사하여 사용하세요

# 설정 (수정하세요)
RELAY_URL="${RELAY_URL:-ws://localhost:4000/ws/agent}"
AGENT_ID="${AGENT_ID:-$(hostname)-agent}"
AGENT_TOKEN="${AGENT_TOKEN:-}"

# 색상
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo ""
echo "╔════════════════════════════════════════════════╗"
echo "║       🤖 Relaya Agent Quick Start              ║"
echo "╚════════════════════════════════════════════════╝"
echo ""

# 토큰 확인
if [ -z "$AGENT_TOKEN" ]; then
    echo -e "${YELLOW}AGENT_TOKEN이 설정되지 않았습니다.${NC}"
    echo ""
    echo "사용법:"
    echo "  AGENT_TOKEN=your-token ./start-agent.sh"
    echo ""
    echo "또는 스크립트를 편집하여 AGENT_TOKEN을 설정하세요."
    exit 1
fi

# 현재 디렉토리를 workspace로 사용
WORKSPACE="$(pwd)"

echo -e "Relay URL:  ${GREEN}$RELAY_URL${NC}"
echo -e "Agent ID:   ${GREEN}$AGENT_ID${NC}"
echo -e "Workspace:  ${GREEN}$WORKSPACE${NC}"
echo ""

# Relaya 프로젝트 경로 (수정 필요)
RELAYA_PATH="${RELAYA_PATH:-$HOME/Dev/relaya-ai-relay}"

if [ -d "$RELAYA_PATH" ]; then
    cd "$RELAYA_PATH"
    RELAY_URL="$RELAY_URL" \
    AGENT_ID="$AGENT_ID" \
    AGENT_TOKEN="$AGENT_TOKEN" \
    WORKSPACE_ROOT="$WORKSPACE" \
    pnpm --filter @relaya/agent start
else
    echo -e "${RED}Relaya 프로젝트를 찾을 수 없습니다: $RELAYA_PATH${NC}"
    echo "RELAYA_PATH 환경변수를 설정하세요."
    exit 1
fi
