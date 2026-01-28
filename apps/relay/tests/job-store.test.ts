import { describe, it, expect, beforeEach } from "vitest";
import { JobStore } from "../src/store/job-store.js";
import type { Job, CreateJobRequest } from "@relaya/shared";

describe("JobStore", () => {
  let store: JobStore;

  beforeEach(() => {
    store = new JobStore();
  });

  it("creates a job with pending status", () => {
    const request: CreateJobRequest = {
      agentId: "agent-001",
      projectId: "project-001",
      commandId: "build",
      args: ["--release"],
    };
    const job = store.create(request);

    expect(job.id).toBeDefined();
    expect(job.status).toBe("pending");
    expect(job.agentId).toBe("agent-001");
    expect(job.createdAt).toBeDefined();
  });

  it("gets job by id", () => {
    const request: CreateJobRequest = {
      agentId: "agent-001",
      projectId: "project-001",
      commandId: "test",
    };
    const created = store.create(request);
    const found = store.get(created.id);

    expect(found).toEqual(created);
  });

  it("returns undefined for unknown job", () => {
    const found = store.get("unknown-id");
    expect(found).toBeUndefined();
  });

  it("updates job status", () => {
    const request: CreateJobRequest = {
      agentId: "agent-001",
      projectId: "project-001",
      commandId: "test",
    };
    const job = store.create(request);
    const updated = store.updateStatus(job.id, "running");

    expect(updated?.status).toBe("running");
    expect(updated?.startedAt).toBeDefined();
  });

  it("lists jobs by agent", () => {
    store.create({ agentId: "agent-001", projectId: "p1", commandId: "c1" });
    store.create({ agentId: "agent-002", projectId: "p1", commandId: "c1" });
    store.create({ agentId: "agent-001", projectId: "p2", commandId: "c2" });

    const jobs = store.listByAgent("agent-001");
    expect(jobs).toHaveLength(2);
  });
});
