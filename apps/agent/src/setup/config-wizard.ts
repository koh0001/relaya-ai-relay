import * as readline from "node:readline";
import * as fs from "node:fs";
import * as crypto from "node:crypto";
import type { AllowlistEntry } from "../runner/index.js";
import { t } from "../i18n/messages.js";

export interface AgentConfig {
  agentId: string;
  relayUrl: string;
  token: string;
  workspaceRoot: string;
  capabilities: string[];
  allowlist: Record<string, AllowlistEntry>;
  denylist: string[];
}

const DEFAULT_ALLOWLIST: Record<string, AllowlistEntry> = {
  build: {
    command: "npm",
    args: ["run", "build"],
    timeout: 300000,
  },
  test: {
    command: "npm",
    args: ["test"],
    timeout: 300000,
  },
  lint: {
    command: "npm",
    args: ["run", "lint"],
    timeout: 120000,
  },
};

const DEFAULT_DENYLIST = [
  ".env",
  ".env.*",
  "**/*.key",
  "**/*.pem",
  "**/secrets/**",
  "**/credentials/**",
  "**/.git/config",
];

function generateAgentId(): string {
  const adjectives = ["swift", "bright", "calm", "eager", "gentle", "keen", "noble", "quick"];
  const nouns = ["falcon", "phoenix", "tiger", "wolf", "hawk", "lion", "bear", "eagle"];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 1000);
  return `${adj}-${noun}-${num}`;
}

function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

async function registerTokenWithRelay(relayUrl: string, token: string, agentId: string): Promise<boolean> {
  try {
    // ws:// → http:// 변환
    const httpUrl = relayUrl.replace(/^ws/, 'http').replace('/ws/agent', '');
    const response = await fetch(`${httpUrl}/api/tokens/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, agentId })
    });
    return response.ok;
  } catch {
    return false;
  }
}

class ConfigWizard {
  private rl: readline.Interface;

  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
  }

  private question(prompt: string): Promise<string> {
    return new Promise((resolve) => {
      this.rl.question(prompt, (answer) => {
        resolve(answer.trim());
      });
    });
  }

  private printHeader(): void {
    console.log("");
    console.log("╔════════════════════════════════════════════════════╗");
    console.log(`║       🚀 ${t("wizardTitle").padEnd(40)}║`);
    console.log("╚════════════════════════════════════════════════════╝");
    console.log("");
    console.log(t("noConfigFound"));
    console.log(t("pressEnterDefault"));
    console.log("");
  }

  async run(configPath: string): Promise<AgentConfig> {
    this.printHeader();

    // Agent ID
    const defaultId = generateAgentId();
    const agentIdInput = await this.question(
      `  ${t("enterAgentId")} [${defaultId}]: `
    );
    const agentId = agentIdInput || defaultId;

    // Relay URL
    const defaultUrl = "ws://localhost:3000/ws/agent";
    const relayUrlInput = await this.question(
      `  ${t("enterRelayUrl")} [${defaultUrl}]: `
    );
    const relayUrl = relayUrlInput || defaultUrl;

    // Token
    const defaultToken = generateToken();
    console.log("");
    console.log(`  ⚠️  ${t("tokenWarning")}`);
    const tokenInput = await this.question(
      `  ${t("enterToken")} [${t("autoGenerate")}]: `
    );
    const token = tokenInput || defaultToken;

    // Workspace
    const defaultWorkspace = "./workspace";
    const workspaceInput = await this.question(
      `  ${t("enterWorkspace")} [${defaultWorkspace}]: `
    );
    const workspaceRoot = workspaceInput || defaultWorkspace;

    // Commands preset
    console.log("");
    console.log(`  📦 ${t("defaultCommands")}`);
    console.log("     - build: npm run build");
    console.log("     - test: npm test");
    console.log("     - lint: npm run lint");
    const useDefaults = await this.question(
      `  ${t("useDefaultCommands")} [Y/n]: `
    );
    const allowlist =
      useDefaults.toLowerCase() === "n" ? {} : DEFAULT_ALLOWLIST;

    this.rl.close();

    const config: AgentConfig = {
      agentId,
      relayUrl,
      token,
      workspaceRoot,
      capabilities: ["shell", "file"],
      allowlist,
      denylist: DEFAULT_DENYLIST,
    };

    // Save config
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

    console.log("");
    console.log("╔════════════════════════════════════════════════════╗");
    console.log(`║       ✅ ${t("configCreated").padEnd(40)}║`);
    console.log("╚════════════════════════════════════════════════════╝");
    console.log("");
    console.log(`  📁 ${t("savedTo")}: ${configPath}`);
    console.log(`  🔑 Agent ID: ${agentId}`);
    console.log(`  🌐 Relay URL: ${relayUrl}`);

    // 토큰 자동 등록 시도
    if (!tokenInput) {
      console.log("");
      console.log(`  🔄 ${t("registeringToken")}`);
      const registered = await registerTokenWithRelay(relayUrl, token, agentId);
      if (registered) {
        console.log(`  ✅ ${t("tokenRegistered")}`);
      } else {
        console.log(`  ⚠️  ${t("tokenRegisterFailed")}`);
        console.log(`     AGENT_TOKEN=${token}`);
      }
    }
    console.log("");

    return config;
  }
}

export async function runConfigWizard(
  configPath: string
): Promise<AgentConfig> {
  const wizard = new ConfigWizard();
  return wizard.run(configPath);
}

export function configExists(configPath: string): boolean {
  return fs.existsSync(configPath);
}
