import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { JobStore, AgentRegistry } from "./store/index.js";
import { jobRoutes, agentRoutes } from "./routes/index.js";

const PORT = parseInt(process.env.PORT || "3000", 10);
const HOST = process.env.HOST || "0.0.0.0";

const app = Fastify({ logger: true });
const jobStore = new JobStore();
const agentRegistry = new AgentRegistry();

await app.register(cors, { origin: true });

app.get("/health", async () => {
  return { status: "ok", timestamp: new Date().toISOString() };
});

jobRoutes(app, jobStore, agentRegistry);
agentRoutes(app, agentRegistry);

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
