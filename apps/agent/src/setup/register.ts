import * as fs from "node:fs";
import * as readline from "node:readline";
import type { AgentConfig } from "./config-wizard.js";
import { t } from "../i18n/messages.js";

interface RegisterResult {
  success: boolean;
  token?: string;
  agentId?: string;
  message?: string;
}

/**
 * Verify invite code with relay server
 */
async function verifyInviteCode(relayUrl: string, code: string): Promise<{ valid: boolean; expiresAt?: string }> {
  try {
    const httpUrl = relayUrl.replace(/^ws/, "http").replace("/ws/agent", "");
    const res = await fetch(`${httpUrl}/agent/invite/${encodeURIComponent(code)}`);
    if (!res.ok) return { valid: false };
    return (await res.json()) as { valid: boolean; expiresAt?: string };
  } catch {
    return { valid: false };
  }
}

/**
 * Register agent with invite code
 */
async function registerWithInviteCode(
  relayUrl: string,
  code: string,
  agentId: string
): Promise<RegisterResult> {
  try {
    const httpUrl = relayUrl.replace(/^ws/, "http").replace("/ws/agent", "");
    const res = await fetch(`${httpUrl}/agent/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, agentId }),
    });

    if (!res.ok) {
      const error = (await res.json().catch(() => ({ message: "Registration failed" }))) as { message?: string };
      return { success: false, message: error.message || "Registration failed" };
    }

    return (await res.json()) as RegisterResult;
  } catch (err) {
    return {
      success: false,
      message: err instanceof Error ? err.message : "Network error",
    };
  }
}

function question(rl: readline.Interface, prompt: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => resolve(answer.trim()));
  });
}

function generateAgentId(): string {
  const adjectives = ["swift", "bright", "calm", "eager", "gentle", "keen", "noble", "quick"];
  const nouns = ["falcon", "phoenix", "tiger", "wolf", "hawk", "lion", "bear", "eagle"];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 1000);
  return `${adj}-${noun}-${num}`;
}

const DEFAULT_ALLOWLIST = {
  build: { command: "npm", args: ["run", "build"], timeout: 300000 },
  test: { command: "npm", args: ["test"], timeout: 300000 },
  lint: { command: "npm", args: ["run", "lint"], timeout: 120000 },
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

export async function runRegister(configPath: string, inviteCode?: string): Promise<void> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log("");
  console.log("╔════════════════════════════════════════════════════╗");
  console.log("║       🎫 에이전트 초대 코드 등록                    ║");
  console.log("╚════════════════════════════════════════════════════╝");
  console.log("");

  try {
    // Get relay URL
    const defaultUrl = "ws://localhost:3000/ws/agent";
    const relayUrlInput = await question(rl, `  릴레이 서버 URL [${defaultUrl}]: `);
    const relayUrl = relayUrlInput || defaultUrl;

    // Get invite code
    let code = inviteCode;
    if (!code) {
      code = await question(rl, "  초대 코드: ");
    }

    if (!code) {
      console.log("\n  ❌ 초대 코드가 필요합니다.\n");
      rl.close();
      process.exit(1);
    }

    // Verify invite code
    console.log("\n  🔄 초대 코드 확인 중...");
    const verification = await verifyInviteCode(relayUrl, code);

    if (!verification.valid) {
      console.log("  ❌ 유효하지 않거나 만료된 초대 코드입니다.\n");
      rl.close();
      process.exit(1);
    }

    console.log("  ✅ 초대 코드 확인됨");
    if (verification.expiresAt) {
      const expiry = new Date(verification.expiresAt);
      console.log(`     만료: ${expiry.toLocaleString()}`);
    }

    // Get agent ID
    const defaultId = generateAgentId();
    const agentIdInput = await question(rl, `\n  에이전트 ID [${defaultId}]: `);
    const agentId = agentIdInput || defaultId;

    // Get workspace
    const defaultWorkspace = "./workspace";
    const workspaceInput = await question(rl, `  워크스페이스 경로 [${defaultWorkspace}]: `);
    const workspaceRoot = workspaceInput || defaultWorkspace;

    // Register
    console.log("\n  🔄 에이전트 등록 중...");
    const result = await registerWithInviteCode(relayUrl, code, agentId);

    if (!result.success || !result.token) {
      console.log(`  ❌ 등록 실패: ${result.message}\n`);
      rl.close();
      process.exit(1);
    }

    // Create config
    const config: AgentConfig = {
      agentId: result.agentId || agentId,
      relayUrl,
      token: result.token,
      workspaceRoot,
      capabilities: ["shell", "file"],
      allowlist: DEFAULT_ALLOWLIST,
      denylist: DEFAULT_DENYLIST,
    };

    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

    console.log("");
    console.log("╔════════════════════════════════════════════════════╗");
    console.log("║       ✅ 에이전트 등록 완료!                       ║");
    console.log("╚════════════════════════════════════════════════════╝");
    console.log("");
    console.log(`  📁 설정 저장됨: ${configPath}`);
    console.log(`  🔑 에이전트 ID: ${config.agentId}`);
    console.log(`  🌐 릴레이 URL: ${relayUrl}`);
    console.log("");
    console.log("  💡 에이전트를 시작하려면:");
    console.log("     pnpm --filter agent start");
    console.log("");
  } finally {
    rl.close();
  }
}
