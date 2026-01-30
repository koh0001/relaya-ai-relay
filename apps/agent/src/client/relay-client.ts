import WebSocket from "ws";
import fs from "node:fs";
import path from "node:path";
import { minimatch } from "minimatch";
import type { AgentHello, AgentProjectInfo, JobRequestMessage, LogMessage, FileReadRequestMessage, WsMessage } from "@relaya/shared";
import { parseWsMessage } from "@relaya/shared";
import { CommandRunner, ClaudeCodeRunner, type AllowlistEntry } from "../runner/index.js";
import { SkillsLoader } from "../skills/index.js";

interface RelayClientConfig {
  agentId: string;
  relayUrl: string;
  token: string;
  capabilities: string[];
  workspaceRoot: string;
  allowlist: Record<string, AllowlistEntry>;
  denylist?: string[];
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
  heartbeatInterval?: number;
}

// Default patterns for sensitive files
const DEFAULT_DENYLIST = [
  '.env',
  '.env.*',
  '**/*.key',
  '**/*.pem',
  '**/secrets/**',
  '**/.git/**',
  '**/node_modules/**',
];

export class RelayClient {
  private ws: WebSocket | null = null;
  private runner: CommandRunner;
  private claudeCodeRunner: ClaudeCodeRunner;
  private skillsLoader: SkillsLoader;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private connected = false;
  private reconnectAttempts = 0;
  private readonly maxReconnectAttempts: number;
  private readonly heartbeatMs: number;

  constructor(private config: RelayClientConfig) {
    this.runner = new CommandRunner(config.allowlist, config.workspaceRoot);
    this.skillsLoader = new SkillsLoader(config.workspaceRoot);
    this.claudeCodeRunner = new ClaudeCodeRunner(this.skillsLoader);
    this.maxReconnectAttempts = config.maxReconnectAttempts ?? 10;
    this.heartbeatMs = config.heartbeatInterval ?? 30000;
  }

  get isConnected(): boolean {
    return this.connected;
  }

  async connect(): Promise<void> {
    // Scan skills on first connect
    if (!this.connected) {
      await this.skillsLoader.scanAll();
      this.skillsLoader.startWatching();
      console.log(`[${this.getTimestamp()}] Loaded ${this.skillsLoader.size} skills`);
    }

    console.log(`[${this.getTimestamp()}] Connecting to relay at ${this.config.relayUrl}...`);

    try {
      this.ws = new WebSocket(this.config.relayUrl);
    } catch (err) {
      console.error(`[${this.getTimestamp()}] Failed to create WebSocket:`, err);
      this.scheduleReconnect();
      return;
    }

    this.ws.on("open", () => {
      this.connected = true;
      this.reconnectAttempts = 0; // Reset on successful connection
      console.log(`[${this.getTimestamp()}] ✓ Connected to relay`);
      this.sendHello();
      this.startHeartbeat();
    });

    this.ws.on("message", (data: Buffer) => {
      this.handleMessage(data.toString());
    });

    this.ws.on("close", (code, reason) => {
      this.connected = false;
      this.stopHeartbeat();
      console.log(`[${this.getTimestamp()}] ✗ Disconnected from relay (code: ${code})`);
      this.scheduleReconnect();
    });

    this.ws.on("error", (err) => {
      console.error(`[${this.getTimestamp()}] WebSocket error:`, err.message);
    });
  }

  private readProjectInfo(): AgentProjectInfo | undefined {
    try {
      const packageJsonPath = path.join(this.config.workspaceRoot, "package.json");

      if (!fs.existsSync(packageJsonPath)) {
        console.log(`[${this.getTimestamp()}] No package.json found in workspace`);
        return undefined;
      }

      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf-8"));

      const projectInfo: AgentProjectInfo = {
        name: packageJson.name || path.basename(this.config.workspaceRoot),
        version: packageJson.version,
        description: packageJson.description,
        workspacePath: this.config.workspaceRoot,
      };

      console.log(`[${this.getTimestamp()}] Project detected: ${projectInfo.name}${projectInfo.version ? ` v${projectInfo.version}` : ""}`);
      return projectInfo;
    } catch (err) {
      console.log(`[${this.getTimestamp()}] Could not read project info:`, err instanceof Error ? err.message : err);
      return undefined;
    }
  }

  private sendHello(): void {
    const projectInfo = this.readProjectInfo();

    const hello: AgentHello = {
      agentId: this.config.agentId,
      token: this.config.token,
      capabilities: this.config.capabilities,
      projectInfo,
    };
    this.send(hello);
  }

  private handleMessage(data: string): void {
    try {
      const json = JSON.parse(data);

      // Handle auth response
      if (json.type === "auth_ok") {
        console.log(`[${this.getTimestamp()}] ✓ Authenticated as ${json.agentId}`);
        return;
      }

      if (json.type === "error") {
        console.error(`[${this.getTimestamp()}] Relay error: ${json.message}`);
        return;
      }

      if (json.type === "pong") {
        // Heartbeat response received
        return;
      }

      // Handle job request
      if (json.type === "job_request") {
        this.executeJob(json as JobRequestMessage);
        return;
      }
    } catch (err) {
      console.error(`[${this.getTimestamp()}] Failed to parse message:`, err);
    }
  }

  private async executeJob(request: JobRequestMessage): Promise<void> {
    console.log(`[${this.getTimestamp()}] Executing job ${request.jobId}: ${request.commandId}`);

    // Send running status
    this.send({
      type: "job_status",
      jobId: request.jobId,
      status: "running",
    });

    const result = await this.runner.run(
      request.commandId,
      request.args,
      (stream, data) => {
        const logMsg: LogMessage = {
          type: "log",
          jobId: request.jobId,
          stream,
          data,
          timestamp: new Date().toISOString(),
        };
        this.send(logMsg);
      }
    );

    // Send result
    this.send({
      type: "job_result",
      jobId: request.jobId,
      exitCode: result.exitCode,
      duration: result.duration,
      error: result.error,
    });

    console.log(`[${this.getTimestamp()}] Job ${request.jobId} completed with exit code ${result.exitCode}`);
  }

  private send(msg: object): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatInterval = setInterval(() => {
      if (this.connected) {
        this.send({
          type: "heartbeat",
          agentId: this.config.agentId,
          timestamp: new Date().toISOString(),
        });
      }
    }, this.heartbeatMs);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error(`[${this.getTimestamp()}] ✗ Max reconnection attempts (${this.maxReconnectAttempts}) reached. Giving up.`);
      console.error(`[${this.getTimestamp()}] Please check if the relay server is running and restart the agent.`);
      return;
    }

    // Exponential backoff: 1s, 2s, 4s, 8s... max 30s
    const baseInterval = this.config.reconnectInterval || 1000;
    const delay = Math.min(baseInterval * Math.pow(2, this.reconnectAttempts), 30000);

    this.reconnectAttempts++;
    console.log(`[${this.getTimestamp()}] Reconnecting in ${delay / 1000}s (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);

    this.reconnectTimeout = setTimeout(() => {
      this.connect();
    }, delay);
  }

  private getTimestamp(): string {
    return new Date().toLocaleTimeString('ko-KR', { hour12: false });
  }

  disconnect(): void {
    this.stopHeartbeat();
    this.skillsLoader.stopWatching();
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
    console.log(`[${this.getTimestamp()}] Agent disconnected`);
  }
}
