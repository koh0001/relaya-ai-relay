# Roadmap (phased)

## Phase 0: Pipeline ✅
- Relay <-> Agent connectivity (WS)
- Job lifecycle + log streaming
- Allowlist commands, workspace sandbox
- **[NEW]** Dynamic token registration
- **[NEW]** Agent i18n support (en, ko, ja)

## Phase 0.5: Admin Dashboard ✅
- **[NEW]** Role-based access (master/admin/member)
- **[NEW]** Project management (CRUD, Git repos)
- **[NEW]** Team-project-agent linking
- **[NEW]** Permission configuration
- **[NEW]** Agent monitoring & remote control (ping/kick)

## Phase 1: Claude plan + summary
- plan(JSON) with strict schema + validation
- summary(JSON) from logs + exit code

## Phase 2: Patch automation (limited)
- patch(unified diff) generation
- strict path/size validation
- mandatory tests after patch

## Phase 3: Ecosystem
- Webhooks/events
- Multi-agent routing
- Bot integrations (e.g., Moltbot) via Relay API
- Optional PR workflow
