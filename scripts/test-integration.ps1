#!/usr/bin/env pwsh
Write-Host "=== Integration Test ===" -ForegroundColor Green

# Build all packages first
Write-Host "Building packages..." -ForegroundColor Yellow
pnpm run build

# Setup test workspace
Write-Host "Setting up test workspace..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path "workspace/test-project" | Out-Null
@'
{
  "name": "test-project",
  "version": "1.0.0",
  "scripts": {
    "build": "echo Building...",
    "test": "echo Tests passed"
  }
}
'@ | Out-File -FilePath "workspace/test-project/package.json" -Encoding UTF8

# Copy agent config
Copy-Item "apps/agent/agent.config.example.json" "apps/agent/agent.config.json" -Force

# Create relay .env
@'
PORT=3000
HOST=0.0.0.0
AGENT_TOKEN=agent-secret-token
WORKSPACE_ROOT=./workspace
'@ | Out-File -FilePath "apps/relay/.env" -Encoding UTF8

Write-Host "=== Setup Complete ===" -ForegroundColor Green
Write-Host ""
Write-Host "To run the integration test manually:" -ForegroundColor Cyan
Write-Host "1. Terminal 1: cd apps/relay && pnpm dev"
Write-Host "2. Terminal 2: cd apps/agent && pnpm dev"
Write-Host "3. Terminal 3: curl -X POST http://localhost:3000/jobs -H 'Content-Type: application/json' -d '{`"agentId`":`"agent-001`",`"projectId`":`"test-project`",`"commandId`":`"build`"}'"
Write-Host ""
Write-Host "Or use: curl http://localhost:3000/jobs to see all jobs"
