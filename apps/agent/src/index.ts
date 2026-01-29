#!/usr/bin/env node
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { RelayClient } from "./client/index.js";
import type { AllowlistEntry } from "./runner/index.js";
import { runConfigWizard, configExists, runRegister, type AgentConfig } from "./setup/index.js";
import { t } from "./i18n/messages.js";

// CLI commands
const command = process.argv[2];
const inviteCode = process.argv[3];

function loadConfigFromFile(configPath: string): AgentConfig {
  const configFile = fs.readFileSync(configPath, "utf-8");
  const config = JSON.parse(configFile) as AgentConfig;

  // Environment variables override config file
  if (process.env.RELAY_URL) {
    config.relayUrl = process.env.RELAY_URL;
  }
  if (process.env.AGENT_ID) {
    config.agentId = process.env.AGENT_ID;
  }
  if (process.env.AGENT_TOKEN) {
    config.token = process.env.AGENT_TOKEN;
  }
  if (process.env.WORKSPACE_ROOT) {
    config.workspaceRoot = process.env.WORKSPACE_ROOT;
  }

  return config;
}

async function loadConfig(): Promise<AgentConfig> {
  const configPath = process.env.CONFIG_PATH || "./agent.config.json";

  // Check if config file exists
  if (!configExists(configPath)) {
    // Run interactive setup wizard
    return await runConfigWizard(configPath);
  }

  return loadConfigFromFile(configPath);
}

function printBanner(config: AgentConfig, workspaceRoot: string): void {
  const boxWidth = 50;
  const pad = (str: string, len: number) => str.slice(0, len).padEnd(len);
  const title = `🤖 ${t("startingAgent")}`;

  console.log("");
  console.log("╔" + "═".repeat(boxWidth) + "╗");
  console.log("║" + " ".repeat(Math.floor((boxWidth - title.length + 2) / 2)) + title + " ".repeat(Math.ceil((boxWidth - title.length) / 2)) + "║");
  console.log("╠" + "═".repeat(boxWidth) + "╣");
  console.log("║  Agent ID:  " + pad(config.agentId, boxWidth - 14) + "║");
  console.log("║  Relay:     " + pad(config.relayUrl, boxWidth - 14) + "║");
  console.log("║  Workspace: " + pad(workspaceRoot, boxWidth - 14) + "║");
  console.log("╠" + "═".repeat(boxWidth) + "╣");
  console.log("║  Commands:  " + pad(Object.keys(config.allowlist).slice(0, 5).join(", ") + (Object.keys(config.allowlist).length > 5 ? "..." : ""), boxWidth - 14) + "║");
  console.log("╚" + "═".repeat(boxWidth) + "╝");
  console.log("");
}

function printHelp(): void {
  console.log("");
  console.log("╔════════════════════════════════════════════════════╗");
  console.log("║       🤖 Relaya Agent CLI                          ║");
  console.log("╚════════════════════════════════════════════════════╝");
  console.log("");
  console.log("  Usage: relaya-agent [command] [options]");
  console.log("");
  console.log("  Commands:");
  console.log("    (none)              Start the agent");
  console.log("    register [code]     Register agent with invite code");
  console.log("    help                Show this help message");
  console.log("");
  console.log("  Examples:");
  console.log("    pnpm --filter agent start");
  console.log("    pnpm --filter agent start register AB12CD");
  console.log("");
}

async function main() {
  const configPath = process.env.CONFIG_PATH || "./agent.config.json";

  // Handle CLI commands
  if (command === "help" || command === "--help" || command === "-h") {
    printHelp();
    process.exit(0);
  }

  if (command === "register") {
    await runRegister(configPath, inviteCode);
    process.exit(0);
  }

  try {
    const config = await loadConfig();
    const workspaceRoot = path.resolve(config.workspaceRoot);

    // Ensure workspace exists
    if (!fs.existsSync(workspaceRoot)) {
      fs.mkdirSync(workspaceRoot, { recursive: true });
    }

    // Print startup banner
    printBanner(config, workspaceRoot);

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
      console.log(`\n[Agent] ${t("shutdownGraceful")}`);
      client.disconnect();
      process.exit(0);
    });

    process.on("SIGTERM", () => {
      console.log(`\n[Agent] ${t("receivedSigterm")}`);
      client.disconnect();
      process.exit(0);
    });
  } catch (err) {
    console.error("");
    console.error("╔════════════════════════════════════════════════╗");
    console.error(`║              ❌ ${t("startupFailed").padEnd(30)}║`);
    console.error("╚════════════════════════════════════════════════╝");
    console.error("");
    console.error("Error:", err instanceof Error ? err.message : err);
    console.error("");
    console.error(t("ensureConfig"));
    console.error(`  1. ${t("configExists")}`);
    console.error(`  2. ${t("validJson")}`);
    console.error(`  3. ${t("requiredFields")}`);
    console.error("");
    process.exit(1);
  }
}

main();
