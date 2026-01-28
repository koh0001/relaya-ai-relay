# Repository structure

This repo is a pnpm monorepo.

- `apps/relay/`   Relay server (server host)
  - `src/routes/`   API routes (auth, jobs, agents, teams, projects, master)
  - `src/store/`    Data stores (JobStore, AgentRegistry, TeamStore, ProjectStore, TokenStore)
  - `src/ws/`       WebSocket gateway
  - `src/middleware/` Auth & localhost middleware
- `apps/agent/`   LAN agent (worker host)
  - `src/setup/`    Config wizard
  - `src/i18n/`     Internationalization (en, ko, ja)
- `apps/web/`     Web UI (mobile browser)
  - `src/pages/`    Pages (Login, Chat, Admin Dashboard)
  - `src/components/` UI components (AgentManager, ProjectManager, TeamManager)
  - `src/api/`      Relay API client
  - `src/hooks/`    React hooks (useAuth, useMessageSync)
- `packages/shared/`  shared schemas/types (Zod)
- `prompts/`      prompt packs for code generation
- `docs/`         design docs (i18n + operator docs)
  - `docs/plans/`   Implementation plans

## Naming
- Project: Relaya
- Repo: relaya-ai-relay
- Components: Relaya Relay / Relaya Agent / Relaya Web
