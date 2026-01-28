import { describe, it, expect } from "vitest";
import {
  WsMessageSchema,
  JobRequestMessage,
  LogMessage,
  JobStatusMessage,
  JobResultMessage,
  parseWsMessage,
} from "../src/index.js";

describe("WsMessageSchema", () => {
  it("parses job_request message", () => {
    const msg: JobRequestMessage = {
      type: "job_request",
      jobId: "job-123",
      commandId: "build",
      args: ["--release"],
      workspaceRoot: "/workspace/project",
    };
    const result = WsMessageSchema.safeParse(msg);
    expect(result.success).toBe(true);
  });

  it("parses log message", () => {
    const msg: LogMessage = {
      type: "log",
      jobId: "job-123",
      stream: "stdout",
      data: "Building...",
      timestamp: new Date().toISOString(),
    };
    const result = WsMessageSchema.safeParse(msg);
    expect(result.success).toBe(true);
  });

  it("parses job_status message", () => {
    const msg: JobStatusMessage = {
      type: "job_status",
      jobId: "job-123",
      status: "running",
    };
    const result = WsMessageSchema.safeParse(msg);
    expect(result.success).toBe(true);
  });

  it("parses job_result message", () => {
    const msg: JobResultMessage = {
      type: "job_result",
      jobId: "job-123",
      exitCode: 0,
      duration: 1234,
    };
    const result = WsMessageSchema.safeParse(msg);
    expect(result.success).toBe(true);
  });
});

describe("parseWsMessage", () => {
  it("parses valid JSON message", () => {
    const json = JSON.stringify({ type: "log", jobId: "j1", stream: "stdout", data: "hi", timestamp: new Date().toISOString() });
    const result = parseWsMessage(json);
    expect(result.success).toBe(true);
  });

  it("returns error for invalid JSON", () => {
    const result = parseWsMessage("not json");
    expect(result.success).toBe(false);
  });
});
