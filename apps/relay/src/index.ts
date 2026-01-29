import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import websocket from "@fastify/websocket";
import { JobStore, AgentRegistry, MessageStore, AuthStore, ConfigStore, DevJobStore, ProjectStore, TeamStore, TokenStore } from "./store/index.js";
import { jobRoutes, agentRoutes, messageRoutes, authRoutes, chatRoutes, setupRoutes, getOrCreateSetupKey, printSetupKey, devJobRoutes, projectRoutes, teamRoutes, masterRoutes, tokenRoutes } from "./routes/index.js";
import { setupAgentGateway } from "./ws/index.js";
import { localhostOnly } from "./middleware/localhost-only.js";

const PORT = parseInt(process.env.PORT || "3000", 10);
const HOST = process.env.HOST || "0.0.0.0";
const DATA_DIR = process.env.DATA_DIR || "./data";
const AGENT_TOKENS = process.env.AGENT_TOKEN?.split(",").map(t => t.trim()).filter(Boolean) || ["default-agent-token"];

const app = Fastify({ logger: true });
const jobStore = new JobStore();
const agentRegistry = new AgentRegistry(DATA_DIR);
const messageStore = new MessageStore();
const authStore = new AuthStore();
const configStore = new ConfigStore();
const devJobStore = new DevJobStore();
const projectStore = new ProjectStore();
const teamStore = new TeamStore(DATA_DIR, agentRegistry);
const tokenStore = new TokenStore(AGENT_TOKENS);

await app.register(cors, { origin: true });
await app.register(websocket);

app.get("/health", async () => {
  return { status: "ok", timestamp: new Date().toISOString() };
});

jobRoutes(app, jobStore, agentRegistry);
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
setupAgentGateway(app, agentRegistry, jobStore, tokenStore);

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
