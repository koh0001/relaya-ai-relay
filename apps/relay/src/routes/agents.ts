import type { FastifyInstance } from "fastify";
import type { AgentRegistry } from "../store/agent-registry.js";

export function agentRoutes(app: FastifyInstance, agentRegistry: AgentRegistry) {
  // List online agents
  app.get("/agents", async (_request, reply) => {
    try {
      const agents = agentRegistry.listOnline();
      if (!Array.isArray(agents)) {
        app.log.error("Agent registry returned invalid data");
        return reply.status(500).send({ error: "invalid_registry_response" });
      }
      return agents;
    } catch (error) {
      app.log.error({ error }, "Failed to list agents");
      return reply.status(500).send({ error: "list_agents_failed" });
    }
  });

  // Get agent by ID
  app.get<{ Params: { id: string } }>("/agents/:id", async (request, reply) => {
    try {
      const agentId = request.params.id?.trim();
      if (!agentId) {
        return reply.status(400).send({ error: "invalid_agent_id" });
      }

      const agent = agentRegistry.get(agentId);
      if (!agent) {
        return reply.status(404).send({ error: "agent_not_found" });
      }
      return agent;
    } catch (error) {
      app.log.error({ error, agentId: request.params.id }, "Failed to get agent");
      return reply.status(500).send({ error: "get_agent_failed" });
    }
  });
}
