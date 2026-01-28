#!/bin/bash
set -e

echo "=== Integration Test ==="

# Build all packages first
echo "Building packages..."
pnpm run build

# Setup test workspace
echo "Setting up test workspace..."
mkdir -p workspace/test-project
cat > workspace/test-project/package.json << 'EOF'
{
  "name": "test-project",
  "version": "1.0.0",
  "scripts": {
    "build": "echo Building...",
    "test": "echo Tests passed"
  }
}
EOF

# Copy agent config
cp apps/agent/agent.config.example.json apps/agent/agent.config.json

# Create relay .env
cat > apps/relay/.env << 'EOF'
PORT=3000
HOST=0.0.0.0
AGENT_TOKEN=agent-secret-token
WORKSPACE_ROOT=./workspace
EOF

echo "=== Setup Complete ==="
echo ""
echo "To run the integration test manually:"
echo "1. Terminal 1: cd apps/relay && pnpm dev"
echo "2. Terminal 2: cd apps/agent && pnpm dev"
echo "3. Terminal 3: curl -X POST http://localhost:3000/jobs -H 'Content-Type: application/json' -d '{\"agentId\":\"agent-001\",\"projectId\":\"test-project\",\"commandId\":\"build\"}'"
echo ""
echo "Or use: curl http://localhost:3000/jobs to see all jobs"
