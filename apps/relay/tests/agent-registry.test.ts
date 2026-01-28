import { describe, it, expect, beforeEach, vi } from "vitest";
import { AgentRegistry } from "../src/store/agent-registry.js";
import type { WebSocket } from "ws";

describe("AgentRegistry", () => {
  let registry: AgentRegistry;

  beforeEach(() => {
    registry = new AgentRegistry();
  });

  const mockWs = { readyState: 1 } as WebSocket;

  it("registers an agent", () => {
    registry.register("agent-001", mockWs, ["shell", "file"]);
    const agent = registry.get("agent-001");

    expect(agent).toBeDefined();
    expect(agent?.status).toBe("online");
    expect(agent?.capabilities).toEqual(["shell", "file"]);
  });

  it("unregisters an agent", () => {
    registry.register("agent-001", mockWs, []);
    registry.unregister("agent-001");

    expect(registry.get("agent-001")).toBeUndefined();
  });

  it("lists online agents", () => {
    registry.register("agent-001", mockWs, []);
    registry.register("agent-002", mockWs, []);

    const agents = registry.listOnline();
    expect(agents).toHaveLength(2);
  });

  it("marks agent as busy", () => {
    registry.register("agent-001", mockWs, []);
    registry.setBusy("agent-001", "job-123");

    const agent = registry.get("agent-001");
    expect(agent?.status).toBe("busy");
    expect(agent?.currentJobId).toBe("job-123");
  });

  it("marks agent as available", () => {
    registry.register("agent-001", mockWs, []);
    registry.setBusy("agent-001", "job-123");
    registry.setAvailable("agent-001");

    const agent = registry.get("agent-001");
    expect(agent?.status).toBe("online");
    expect(agent?.currentJobId).toBeUndefined();
  });

  it("returns socket for agent", () => {
    registry.register("agent-001", mockWs, []);
    const socket = registry.getSocket("agent-001");

    expect(socket).toBe(mockWs);
  });
});
