import "dotenv/config";
import fs from "node:fs";
import path from "node:path";

interface AgentConfig {
  agentId: string;
  relayUrl: string;
  token: string;
  workspaceRoot: string;
  capabilities: string[];
  allowlist: Record<string, { command: string; args: string[]; timeout: number }>;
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
    console.log(`Agent ${config.agentId} starting...`);
    console.log(`Relay URL: ${config.relayUrl}`);
    console.log(`Workspace: ${path.resolve(config.workspaceRoot)}`);
    console.log(`Allowed commands: ${Object.keys(config.allowlist).join(", ")}`);

    // TODO: Connect to relay
    console.log("Agent initialized (connection not implemented yet)");
  } catch (err) {
    console.error("Failed to start agent:", err);
    process.exit(1);
  }
}

main();
