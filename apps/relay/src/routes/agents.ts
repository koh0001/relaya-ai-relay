import type { FastifyInstance } from "fastify";
import type { AgentRegistry } from "../store/agent-registry.js";

export function agentRoutes(app: FastifyInstance, agentRegistry: AgentRegistry) {
  // List online agents
  app.get("/agents", async () => {
    return agentRegistry.listOnline();
  });

  // Get agent by ID
  app.get<{ Params: { id: string } }>("/agents/:id", async (request, reply) => {
    const agent = agentRegistry.get(request.params.id);
    if (!agent) {
      return reply.status(404).send({ error: "agent_not_found" });
    }
    return agent;
  });
}
