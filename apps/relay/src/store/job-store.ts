import { nanoid } from "nanoid";
import type { Job, CreateJobRequest, JobStatus, PermissionConfig } from "@relaya/shared";

export class JobStore {
  private jobs: Map<string, Job> = new Map();

  create(request: CreateJobRequest, permissions?: PermissionConfig): Job {
    const job: Job = {
      id: `job-${nanoid(12)}`,
      agentId: request.agentId,
      projectId: request.projectId,
      commandId: request.commandId,
      args: request.args ?? [],
      status: "pending",
      permissions, // 프로젝트 권한 정보
      createdAt: new Date().toISOString(),
    };
    this.jobs.set(job.id, job);
    return job;
  }

  get(id: string): Job | undefined {
    return this.jobs.get(id);
  }

  updateStatus(id: string, status: JobStatus): Job | undefined {
    const job = this.jobs.get(id);
    if (!job) return undefined;

    const now = new Date().toISOString();
    const updated: Job = { ...job, status };

    if (status === "running" && !job.startedAt) {
      updated.startedAt = now;
    }
    if (["succeeded", "failed", "cancelled"].includes(status)) {
      updated.completedAt = now;
    }

    this.jobs.set(id, updated);
    return updated;
  }

  complete(id: string, exitCode: number, error?: string): Job | undefined {
    const job = this.jobs.get(id);
    if (!job) return undefined;

    const status: JobStatus = exitCode === 0 ? "succeeded" : "failed";
    const updated: Job = {
      ...job,
      status,
      exitCode,
      error,
      completedAt: new Date().toISOString(),
    };

    this.jobs.set(id, updated);
    return updated;
  }

  listByAgent(agentId: string): Job[] {
    return Array.from(this.jobs.values()).filter((j) => j.agentId === agentId);
  }

  listAll(): Job[] {
    return Array.from(this.jobs.values());
  }

  getPendingForAgent(agentId: string): Job | undefined {
    return Array.from(this.jobs.values()).find(
      (j) => j.agentId === agentId && j.status === "pending"
    );
  }
}
