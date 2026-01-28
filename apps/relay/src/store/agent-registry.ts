import type { WebSocket } from "ws";
import type { AgentInfo } from "@relaya/shared";

interface AgentEntry {
  info: AgentInfo;
  socket: WebSocket;
}

export class AgentRegistry {
  private agents: Map<string, AgentEntry> = new Map();

  register(agentId: string, socket: WebSocket, capabilities: string[]): AgentInfo {
    const info: AgentInfo = {
      agentId,
      status: "online",
      capabilities,
      connectedAt: new Date().toISOString(),
    };
    this.agents.set(agentId, { info, socket });
    return info;
  }

  unregister(agentId: string): void {
    this.agents.delete(agentId);
  }

  get(agentId: string): AgentInfo | undefined {
    return this.agents.get(agentId)?.info;
  }

  getSocket(agentId: string): WebSocket | undefined {
    return this.agents.get(agentId)?.socket;
  }

  setBusy(agentId: string, jobId: string): void {
    const entry = this.agents.get(agentId);
    if (entry) {
      entry.info.status = "busy";
      entry.info.currentJobId = jobId;
    }
  }

  setAvailable(agentId: string): void {
    const entry = this.agents.get(agentId);
    if (entry) {
      entry.info.status = "online";
      entry.info.currentJobId = undefined;
    }
  }

  listOnline(): AgentInfo[] {
    return Array.from(this.agents.values()).map((e) => e.info);
  }

  isAvailable(agentId: string): boolean {
    const agent = this.get(agentId);
    return agent?.status === "online";
  }
}
