import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import websocket from "@fastify/websocket";
import { JobStore, AgentRegistry, MessageStore } from "./store/index.js";
import { jobRoutes, agentRoutes, messageRoutes } from "./routes/index.js";
import { setupAgentGateway } from "./ws/index.js";

const PORT = parseInt(process.env.PORT || "3000", 10);
const HOST = process.env.HOST || "0.0.0.0";
const AGENT_TOKEN = process.env.AGENT_TOKEN || "default-agent-token";

const app = Fastify({ logger: true });
const jobStore = new JobStore();
const agentRegistry = new AgentRegistry();
const messageStore = new MessageStore();

await app.register(cors, { origin: true });
await app.register(websocket);

app.get("/health", async () => {
  return { status: "ok", timestamp: new Date().toISOString() };
});

jobRoutes(app, jobStore, agentRegistry);
agentRoutes(app, agentRegistry);
messageRoutes(app, messageStore);
setupAgentGateway(app, agentRegistry, jobStore, AGENT_TOKEN);

async function start() {
  try {
    await app.listen({ port: PORT, host: HOST });
    console.log(`Relay server running at http://${HOST}:${PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();
