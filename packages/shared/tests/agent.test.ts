import { describe, it, expect } from "vitest";
import { AgentHelloSchema, type AgentHello } from "../src/index.js";

describe("AgentHelloSchema", () => {
  it("validates valid agent hello", () => {
    const data: AgentHello = {
      agentId: "agent-001",
      token: "secret-token-123",
      capabilities: ["shell", "file"],
    };
    const result = AgentHelloSchema.safeParse(data);
    expect(result.success).toBe(true);
  });

  it("rejects missing agentId", () => {
    const data = { token: "secret" };
    const result = AgentHelloSchema.safeParse(data);
    expect(result.success).toBe(false);
  });

  it("rejects empty agentId", () => {
    const data = { agentId: "", token: "secret" };
    const result = AgentHelloSchema.safeParse(data);
    expect(result.success).toBe(false);
  });
});
