import { describe, it, expect } from "vitest";
import {
  JobSchema,
  JobStatus,
  CreateJobRequestSchema,
  type Job,
  type CreateJobRequest,
} from "../src/index.js";

describe("JobSchema", () => {
  it("validates complete job", () => {
    const job: Job = {
      id: "job-123",
      agentId: "agent-001",
      projectId: "project-001",
      commandId: "build",
      args: ["--release"],
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    const result = JobSchema.safeParse(job);
    expect(result.success).toBe(true);
  });

  it("validates all status transitions", () => {
    const statuses: JobStatus[] = ["pending", "running", "succeeded", "failed", "cancelled"];
    statuses.forEach((status) => {
      const job = {
        id: "job-123",
        agentId: "agent-001",
        projectId: "proj",
        commandId: "test",
        status,
        createdAt: new Date().toISOString(),
      };
      expect(JobSchema.safeParse(job).success).toBe(true);
    });
  });
});

describe("CreateJobRequestSchema", () => {
  it("validates job creation request", () => {
    const request: CreateJobRequest = {
      agentId: "agent-001",
      projectId: "project-001",
      commandId: "build",
      args: ["--verbose"],
    };
    const result = CreateJobRequestSchema.safeParse(request);
    expect(result.success).toBe(true);
  });

  it("defaults args to empty array", () => {
    const request = {
      agentId: "agent-001",
      projectId: "project-001",
      commandId: "test",
    };
    const result = CreateJobRequestSchema.parse(request);
    expect(result.args).toEqual([]);
  });
});
