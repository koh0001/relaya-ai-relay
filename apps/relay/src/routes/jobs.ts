import type { FastifyInstance } from "fastify";
import { CreateJobRequestSchema } from "@relaya/shared";
import type { JobStore } from "../store/job-store.js";
import type { AgentRegistry } from "../store/agent-registry.js";
import type { ProjectStore } from "../store/project-store.js";
import { dispatchJobToAgent } from "../ws/index.js";

export function jobRoutes(
  app: FastifyInstance,
  jobStore: JobStore,
  agentRegistry: AgentRegistry,
  projectStore: ProjectStore
) {
  // Create job
  app.post("/jobs", async (request, reply) => {
    const parseResult = CreateJobRequestSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: "validation_error",
        details: parseResult.error.issues,
      });
    }

    const { agentId, projectId } = parseResult.data;
    const agent = agentRegistry.get(agentId);

    if (!agent) {
      return reply.status(404).send({ error: "agent_not_found" });
    }

    // 프로젝트 권한 조회
    const project = projectStore.get(projectId);
    const permissions = project?.permissions ?? projectStore.getDefaultPermissions();

    const job = jobStore.create(parseResult.data, permissions);

    // Immediately dispatch if agent is available
    dispatchJobToAgent(agentId, agentRegistry, jobStore);

    return reply.status(201).send(job);
  });

  // Get job by ID
  app.get<{ Params: { id: string } }>("/jobs/:id", async (request, reply) => {
    const job = jobStore.get(request.params.id);
    if (!job) {
      return reply.status(404).send({ error: "job_not_found" });
    }
    return job;
  });

  // List all jobs
  app.get("/jobs", async () => {
    return jobStore.listAll();
  });
}
