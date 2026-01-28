import type { FastifyInstance } from "fastify";
import type { DevJobStore } from "../store/dev-job-store.js";
import type { AgentRegistry } from "../store/agent-registry.js";
import type { CreateDevJobRequest } from "@relaya/shared";

export function devJobRoutes(
  app: FastifyInstance,
  devJobStore: DevJobStore,
  agentRegistry: AgentRegistry
) {
  // List all dev jobs
  app.get("/dev-jobs", async () => {
    return devJobStore.listAll();
  });

  // Get dev job by ID
  app.get<{ Params: { id: string } }>("/dev-jobs/:id", async (request, reply) => {
    const job = devJobStore.get(request.params.id);
    if (!job) {
      return reply.status(404).send({ error: "dev_job_not_found" });
    }
    return job;
  });

  // Create dev job
  app.post<{ Body: CreateDevJobRequest }>("/dev-jobs", async (request, reply) => {
    const { agentId, projectId, prompt } = request.body;

    if (!agentId || !projectId || !prompt) {
      return reply.status(400).send({ error: "missing_required_fields" });
    }

    // Check if agent is online
    const agent = agentRegistry.get(agentId);
    if (!agent || agent.status !== "online") {
      return reply.status(400).send({ error: "agent_not_available" });
    }

    const job = devJobStore.create({ agentId, projectId, prompt });
    return reply.status(201).send(job);
  });

  // List dev jobs by agent
  app.get<{ Params: { agentId: string } }>(
    "/agents/:agentId/dev-jobs",
    async (request) => {
      return devJobStore.listByAgent(request.params.agentId);
    }
  );

  // List dev jobs by project
  app.get<{ Params: { projectId: string } }>(
    "/projects/:projectId/dev-jobs",
    async (request) => {
      return devJobStore.listByProject(request.params.projectId);
    }
  );
}
