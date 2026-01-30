import { EventEmitter } from "node:events";
import type { WebSocket } from "ws";
import type { AgentInfo } from "@relaya/shared";
import * as fs from "node:fs";
import * as path from "node:path";

interface AgentEntry {
  info: AgentInfo;
  socket: WebSocket;
}

export interface PersistedAgent {
  agentId: string;
  name: string;
  firstSeen: string;
  lastSeen: string;
}

interface AgentRegistryData {
  agents: Record<string, PersistedAgent>;
}

export type AgentEventType = "agent:connected" | "agent:disconnected" | "agent:status_changed";

export interface AgentEvent {
  type: AgentEventType;
  agentId: string;
  status: "online" | "offline" | "busy";
  timestamp: string;
}

export class AgentRegistry extends EventEmitter {
  private agents: Map<string, AgentEntry> = new Map();
  private persistedAgents: Map<string, PersistedAgent> = new Map();
  private filePath: string;

  constructor(dataDir: string = "./data") {
    super();
    this.filePath = path.join(dataDir, "agents.json");
    this.load();
  }

  private load(): void {
    try {
      if (fs.existsSync(this.filePath)) {
        const data: AgentRegistryData = JSON.parse(
          fs.readFileSync(this.filePath, "utf-8")
        );
        for (const [id, agent] of Object.entries(data.agents)) {
          this.persistedAgents.set(id, agent);
        }
      }
    } catch (err) {
      console.error("Failed to load agent registry:", err);
    }
  }

  private save(): void {
    const data: AgentRegistryData = {
      agents: Object.fromEntries(this.persistedAgents),
    };
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2));
  }

  register(agentId: string, socket: WebSocket, capabilities: string[]): AgentInfo {
    const now = new Date().toISOString();
    const info: AgentInfo = {
      agentId,
      status: "online",
      capabilities,
      connectedAt: now,
    };
    this.agents.set(agentId, { info, socket });

    // 영구 저장소 업데이트
    const existing = this.persistedAgents.get(agentId);
    this.persistedAgents.set(agentId, {
      agentId,
      name: agentId,
      firstSeen: existing?.firstSeen || now,
      lastSeen: now,
    });
    this.save();

    // 연결 이벤트 발생
    this.emitAgentEvent("agent:connected", agentId, "online");

    return info;
  }

  unregister(agentId: string): void {
    this.agents.delete(agentId);

    // lastSeen만 업데이트 (삭제하지 않음)
    const existing = this.persistedAgents.get(agentId);
    if (existing) {
      existing.lastSeen = new Date().toISOString();
      this.save();
    }

    // 연결 해제 이벤트 발생
    this.emitAgentEvent("agent:disconnected", agentId, "offline");
  }

  private emitAgentEvent(type: AgentEventType, agentId: string, status: "online" | "offline" | "busy"): void {
    const event: AgentEvent = {
      type,
      agentId,
      status,
      timestamp: new Date().toISOString(),
    };
    this.emit("agentEvent", event);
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
      this.emitAgentEvent("agent:status_changed", agentId, "busy");
    }
  }

  setAvailable(agentId: string): void {
    const entry = this.agents.get(agentId);
    if (entry) {
      entry.info.status = "online";
      entry.info.currentJobId = undefined;
      this.emitAgentEvent("agent:status_changed", agentId, "online");
    }
  }

  listOnline(): AgentInfo[] {
    return Array.from(this.agents.values()).map((e) => e.info);
  }

  isAvailable(agentId: string): boolean {
    const agent = this.get(agentId);
    return agent?.status === "online";
  }

  listKnown(): PersistedAgent[] {
    return Array.from(this.persistedAgents.values());
  }

  isKnown(agentId: string): boolean {
    return this.persistedAgents.has(agentId);
  }

  removeAgent(agentId: string): boolean {
    const deleted = this.persistedAgents.delete(agentId);
    if (deleted) {
      this.agents.delete(agentId);
      this.save();
    }
    return deleted;
  }
}
