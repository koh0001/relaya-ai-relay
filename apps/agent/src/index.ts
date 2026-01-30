#!/usr/bin/env node
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { RelayClient } from "./client/index.js";
import type { AllowlistEntry } from "./runner/index.js";
import { runConfigWizard, configExists, runRegister, type AgentConfig } from "./setup/index.js";
import { t } from "./i18n/messages.js";

// Parse CLI arguments
function parseArgs(): { command?: string; positional: string[]; args: Record<string, string> } {
  const args: Record<string, string> = {};
  const positional: string[] = [];
  let command: string | undefined;

  for (let i = 2; i < process.argv.length; i++) {
    const arg = process.argv[i];

    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const nextArg = process.argv[i + 1];
      if (nextArg && !nextArg.startsWith('-')) {
        args[key] = nextArg;
        i++;
      } else {
        args[key] = 'true';
      }
    } else if (arg.startsWith('-') && arg.length === 2) {
      const key = arg.slice(1);
      const nextArg = process.argv[i + 1];
      if (nextArg && !nextArg.startsWith('-')) {
        args[key] = nextArg;
        i++;
      } else {
        args[key] = 'true';
      }
    } else if (!command) {
      command = arg;
    } else {
      positional.push(arg);
    }
  }

  return { command, positional, args };
}

const { command, positional, args: cliArgs } = parseArgs();

// Default allowlist for quick start (pnpm 프로젝트 기준)
const DEFAULT_ALLOWLIST: Record<string, AllowlistEntry> = {
  // 빌드/테스트
  build: { command: "pnpm", args: ["build"], timeout: 300000 },
  test: { command: "pnpm", args: ["test"], timeout: 120000 },
  lint: { command: "pnpm", args: ["lint"], timeout: 60000 },
  format: { command: "pnpm", args: ["format"], timeout: 60000 },
  typecheck: { command: "pnpm", args: ["typecheck"], timeout: 120000 },

  // Git (읽기 전용)
  status: { command: "git", args: ["status"], timeout: 10000 },
  diff: { command: "git", args: ["diff"], timeout: 30000 },

  // 프로젝트 정보 (플랫폼별 명령은 에이전트에서 처리)
  files: { command: "ls", args: ["-la"], timeout: 10000 },
  tree: { command: "tree", args: ["-L", "2"], timeout: 10000 },
};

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

function loadConfigFromCliArgs(): AgentConfig | null {
  // Support: --url, --id, --token, --workspace (or short: -u, -i, -t, -w)
  const url = cliArgs['url'] || cliArgs['u'] || cliArgs['relay-url'] || process.env.RELAY_URL;
  const id = cliArgs['id'] || cliArgs['i'] || cliArgs['agent-id'] || process.env.AGENT_ID;
  const token = cliArgs['token'] || cliArgs['t'] || cliArgs['agent-token'] || process.env.AGENT_TOKEN;
  const workspace = cliArgs['workspace'] || cliArgs['w'] || process.env.WORKSPACE_ROOT || './workspace';

  // If essential args are provided via CLI, create config
  if (url && id && token) {
    return {
      agentId: id,
      relayUrl: url,
      token: token,
      workspaceRoot: workspace,
      capabilities: ['shell', 'file'],
      allowlist: DEFAULT_ALLOWLIST,
      denylist: ['.env', '.env.*', '**/*.key', '**/*.pem', '**/secrets/**'],
    };
  }

  return null;
}

async function loadConfig(): Promise<AgentConfig> {
  // Priority 1: CLI arguments (for quick one-liner execution)
  const cliConfig = loadConfigFromCliArgs();
  if (cliConfig) {
    return cliConfig;
  }

  const configPath = process.env.CONFIG_PATH || "./agent.config.json";

  // Priority 2: Config file
  if (configExists(configPath)) {
    return loadConfigFromFile(configPath);
  }

  // Priority 3: Interactive setup wizard
  return await runConfigWizard(configPath);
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
  console.log("  Options (for quick start without config file):");
  console.log("    --url, -u           Relay WebSocket URL");
  console.log("    --id, -i            Agent ID");
  console.log("    --token, -t         Agent token");
  console.log("    --workspace, -w     Workspace root directory (default: ./workspace)");
  console.log("");
  console.log("  Examples:");
  console.log("    # With config file (interactive setup):");
  console.log("    pnpm agent:dev");
  console.log("");
  console.log("    # Quick start with CLI args:");
  console.log("    pnpm agent:dev -- --url ws://localhost:4000/ws/agent --id my-agent --token secret");
  console.log("");
  console.log("    # Using environment variables:");
  console.log("    RELAY_URL=ws://localhost:4000/ws/agent AGENT_ID=my-agent AGENT_TOKEN=secret pnpm agent:dev");
  console.log("");
  console.log("    # Register with invite code:");
  console.log("    pnpm agent:dev register AB12CD");
  console.log("");
}

async function main() {
  const configPath = process.env.CONFIG_PATH || "./agent.config.json";

  // Handle CLI commands
  if (command === "help" || cliArgs['help'] || cliArgs['h']) {
    printHelp();
    process.exit(0);
  }

  if (command === "register") {
    // Get invite code from CLI args or positional argument
    const inviteCode = cliArgs['code'] || cliArgs['c'] || positional[0];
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
