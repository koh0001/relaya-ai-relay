import WebSocket from "ws";
import type { AgentHello, JobRequestMessage, LogMessage, WsMessage } from "@relaya/shared";
import { parseWsMessage } from "@relaya/shared";
import { CommandRunner, type AllowlistEntry } from "../runner/index.js";

interface RelayClientConfig {
  agentId: string;
  relayUrl: string;
  token: string;
  capabilities: string[];
  workspaceRoot: string;
  allowlist: Record<string, AllowlistEntry>;
  reconnectInterval?: number;
}

export class RelayClient {
  private ws: WebSocket | null = null;
  private runner: CommandRunner;
  private reconnectTimeout: NodeJS.Timeout | null = null;

  constructor(private config: RelayClientConfig) {
    this.runner = new CommandRunner(config.allowlist, config.workspaceRoot);
  }

  connect(): void {
    console.log(`Connecting to relay at ${this.config.relayUrl}...`);

    this.ws = new WebSocket(this.config.relayUrl);

    this.ws.on("open", () => {
      console.log("Connected to relay");
      this.sendHello();
    });

    this.ws.on("message", (data: Buffer) => {
      this.handleMessage(data.toString());
    });

    this.ws.on("close", () => {
      console.log("Disconnected from relay");
      this.scheduleReconnect();
    });

    this.ws.on("error", (err) => {
      console.error("WebSocket error:", err.message);
    });
  }

  private sendHello(): void {
    const hello: AgentHello = {
      agentId: this.config.agentId,
      token: this.config.token,
      capabilities: this.config.capabilities,
    };
    this.send(hello);
  }

  private handleMessage(data: string): void {
    try {
      const json = JSON.parse(data);

      // Handle auth response
      if (json.type === "auth_ok") {
        console.log(`Authenticated as ${json.agentId}`);
        return;
      }

      if (json.type === "error") {
        console.error(`Relay error: ${json.message}`);
        return;
      }

      // Handle job request
      if (json.type === "job_request") {
        this.executeJob(json as JobRequestMessage);
        return;
      }
    } catch (err) {
      console.error("Failed to parse message:", err);
    }
  }

  private async executeJob(request: JobRequestMessage): Promise<void> {
    console.log(`Executing job ${request.jobId}: ${request.commandId}`);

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

    console.log(`Job ${request.jobId} completed with exit code ${result.exitCode}`);
  }

  private send(msg: object): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private scheduleReconnect(): void {
    const interval = this.config.reconnectInterval || 5000;
    console.log(`Reconnecting in ${interval}ms...`);

    this.reconnectTimeout = setTimeout(() => {
      this.connect();
    }, interval);
  }

  disconnect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }
    this.ws?.close();
  }
}
