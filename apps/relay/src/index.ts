import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import websocket from "@fastify/websocket";
import { JobStore, AgentRegistry, MessageStore, AuthStore, ConfigStore, DevJobStore, ProjectStore, TeamStore, TokenStore, ServerSettingsStore } from "./store/index.js";
import { jobRoutes, agentRoutes, messageRoutes, authRoutes, chatRoutes, setupRoutes, getOrCreateSetupKey, printSetupKey, devJobRoutes, projectRoutes, teamRoutes, masterRoutes, tokenRoutes, serverSettingsRoutes } from "./routes/index.js";
import { setupAgentGateway, setupAdminGateway } from "./ws/index.js";
import { localhostOnly } from "./middleware/localhost-only.js";
import { createInternalOnlyMiddleware } from "./middleware/internal-only.js";

// 환경 변수 파싱 및 검증
const PORT = parseInt(process.env.PORT || "3000", 10);
if (isNaN(PORT) || PORT < 1 || PORT > 65535) {
  console.error(`Invalid PORT: ${process.env.PORT}. Must be a number between 1 and 65535.`);
  process.exit(1);
}

const HOST = process.env.HOST || "0.0.0.0";
const DATA_DIR = process.env.DATA_DIR || "./data";

const AGENT_TOKENS = process.env.AGENT_TOKEN?.split(",").map(t => t.trim()).filter(Boolean) || ["default-agent-token"];
if (AGENT_TOKENS.includes("default-agent-token") && process.env.NODE_ENV === "production") {
  console.warn("⚠️  WARNING: Using default agent token in production. Set AGENT_TOKEN environment variable.");
}

const CORS_ORIGINS = process.env.CORS_ORIGINS?.split(",").map(o => o.trim()).filter(Boolean) || ["http://localhost:5173"];

const app = Fastify({ logger: true });
const jobStore = new JobStore();
const agentRegistry = new AgentRegistry(DATA_DIR);
const messageStore = new MessageStore();
const authStore = new AuthStore();
const configStore = new ConfigStore();
const devJobStore = new DevJobStore();
const projectStore = new ProjectStore();
const teamStore = new TeamStore(DATA_DIR, agentRegistry);
const tokenStore = new TokenStore(DATA_DIR, AGENT_TOKENS);
const serverSettingsStore = new ServerSettingsStore(DATA_DIR);

// CORS 설정 - 환경변수로 허용 origin 지정 (기본값: localhost:5173)
await app.register(cors, {
  origin: CORS_ORIGINS,
  credentials: true,
});
await app.register(websocket);

// 마스터 설정 완료 전까지 내부망/VPN만 허용
const internalOnlyMiddleware = createInternalOnlyMiddleware(authStore);
app.addHook("preHandler", async (request, reply) => {
  // 헬스체크, 에이전트 WebSocket은 항상 허용
  if (request.url === "/health" || request.url.startsWith("/ws/")) {
    return;
  }
  return internalOnlyMiddleware(request, reply);
});

app.get("/health", async () => {
  return { status: "ok", timestamp: new Date().toISOString() };
});

jobRoutes(app, jobStore, agentRegistry, projectStore);
agentRoutes(app, agentRegistry);
messageRoutes(app, messageStore);
authRoutes(app, authStore, configStore);
chatRoutes(app, messageStore, agentRegistry, configStore);
setupRoutes(app, authStore, localhostOnly);
devJobRoutes(app, devJobStore, agentRegistry);
projectRoutes(app, projectStore);
teamRoutes(app, teamStore, authStore, projectStore, agentRegistry);
masterRoutes(app, teamStore, agentRegistry, projectStore);
tokenRoutes(app, tokenStore);
serverSettingsRoutes(app, serverSettingsStore);
setupAgentGateway(app, agentRegistry, jobStore, tokenStore, projectStore, messageStore);
setupAdminGateway(app, agentRegistry, authStore);

async function start() {
  try {
    await app.listen({ port: PORT, host: HOST });
    console.log(`Relay server running at http://${HOST}:${PORT}`);

    // Print setup key if no admin exists
    const setupKey = getOrCreateSetupKey(authStore);
    if (setupKey) {
      printSetupKey(setupKey);
    }
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();
