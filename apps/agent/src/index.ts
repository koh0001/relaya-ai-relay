import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { RelayClient } from "./client/index.js";
import type { AllowlistEntry } from "./runner/index.js";

interface AgentConfig {
  agentId: string;
  relayUrl: string;
  token: string;
  workspaceRoot: string;
  capabilities: string[];
  allowlist: Record<string, AllowlistEntry>;
  denylist: string[];
}

function loadConfig(): AgentConfig {
  const configPath = process.env.CONFIG_PATH || "./agent.config.json";
  const configFile = fs.readFileSync(configPath, "utf-8");
  return JSON.parse(configFile) as AgentConfig;
}

async function main() {
  try {
    const config = loadConfig();
    const workspaceRoot = path.resolve(config.workspaceRoot);

    // Ensure workspace exists
    if (!fs.existsSync(workspaceRoot)) {
      fs.mkdirSync(workspaceRoot, { recursive: true });
    }

    console.log(`Agent ${config.agentId} starting...`);
    console.log(`Relay URL: ${config.relayUrl}`);
    console.log(`Workspace: ${workspaceRoot}`);
    console.log(`Allowed commands: ${Object.keys(config.allowlist).join(", ")}`);

    const client = new RelayClient({
      agentId: config.agentId,
      relayUrl: config.relayUrl,
      token: config.token,
      capabilities: config.capabilities,
      workspaceRoot,
      allowlist: config.allowlist,
    });

    client.connect();

    // Graceful shutdown
    process.on("SIGINT", () => {
      console.log("\nShutting down...");
      client.disconnect();
      process.exit(0);
    });
  } catch (err) {
    console.error("Failed to start agent:", err);
    process.exit(1);
  }
}

main();
