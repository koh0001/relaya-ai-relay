import { nanoid } from "nanoid";
import type {
  DevJob,
  DevJobStatus,
  DevJobResult,
  CreateDevJobRequest,
} from "@relaya/shared";

export class DevJobStore {
  private jobs: Map<string, DevJob> = new Map();

  create(request: CreateDevJobRequest): DevJob {
    const job: DevJob = {
      id: `devjob-${nanoid(12)}`,
      agentId: request.agentId,
      projectId: request.projectId,
      prompt: request.prompt,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    this.jobs.set(job.id, job);
    return job;
  }

  get(id: string): DevJob | undefined {
    return this.jobs.get(id);
  }

  updateStatus(id: string, status: DevJobStatus): DevJob | undefined {
    const job = this.jobs.get(id);
    if (!job) return undefined;

    const now = new Date().toISOString();
    const updated: DevJob = { ...job, status };

    if (status !== "pending" && !job.startedAt) {
      updated.startedAt = now;
    }
    if (status === "done" || status === "error") {
      updated.completedAt = now;
    }

    this.jobs.set(id, updated);
    return updated;
  }

  complete(id: string, result: DevJobResult): DevJob | undefined {
    const job = this.jobs.get(id);
    if (!job) return undefined;

    const status: DevJobStatus = result.success ? "done" : "error";
    const updated: DevJob = {
      ...job,
      status,
      result,
      completedAt: new Date().toISOString(),
    };

    this.jobs.set(id, updated);
    return updated;
  }

  fail(id: string, error: string): DevJob | undefined {
    const job = this.jobs.get(id);
    if (!job) return undefined;

    const updated: DevJob = {
      ...job,
      status: "error",
      error,
      completedAt: new Date().toISOString(),
    };

    this.jobs.set(id, updated);
    return updated;
  }

  listByAgent(agentId: string): DevJob[] {
    return Array.from(this.jobs.values()).filter((j) => j.agentId === agentId);
  }

  listByProject(projectId: string): DevJob[] {
    return Array.from(this.jobs.values()).filter((j) => j.projectId === projectId);
  }

  listAll(): DevJob[] {
    return Array.from(this.jobs.values());
  }

  getPendingForAgent(agentId: string): DevJob | undefined {
    return Array.from(this.jobs.values()).find(
      (j) => j.agentId === agentId && j.status === "pending"
    );
  }

  getActiveForAgent(agentId: string): DevJob | undefined {
    return Array.from(this.jobs.values()).find(
      (j) =>
        j.agentId === agentId &&
        ["cloning", "analyzing", "working", "committing"].includes(j.status)
    );
  }
}
