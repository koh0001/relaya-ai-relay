import { randomBytes } from "crypto";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";

export interface AgentToken {
  token: string;
  name: string;
  createdAt: string;
  createdBy: string;
  lastUsedAt?: string;
  lastUsedBy?: string;  // agentId
  expiresAt?: string;
  revokedAt?: string;
  usageCount: number;
}

export interface AgentInvite {
  code: string;
  createdAt: string;
  createdBy: string;
  expiresAt: string;
  usedAt?: string;
  usedBy?: string;  // agentId
  resultToken?: string;
}

interface TokenData {
  tokens: AgentToken[];
  invites: AgentInvite[];
}

export class TokenStore {
  private tokens: Map<string, AgentToken> = new Map();
  private invites: Map<string, AgentInvite> = new Map();
  private dataPath: string;
  private saveTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor(dataDir: string = "./data", initialTokens?: string[]) {
    this.dataPath = join(dataDir, "tokens.json");

    // Ensure data directory exists
    const dir = dirname(this.dataPath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }

    this.load();

    // Add initial tokens from env if not already present
    if (initialTokens) {
      for (const token of initialTokens) {
        if (!this.tokens.has(token)) {
          this.tokens.set(token, {
            token,
            name: "환경변수 토큰",
            createdAt: new Date().toISOString(),
            createdBy: "system",
            usageCount: 0,
          });
        }
      }
      this.scheduleSave();
    }
  }

  private load(): void {
    try {
      if (existsSync(this.dataPath)) {
        const data: TokenData = JSON.parse(readFileSync(this.dataPath, "utf-8"));

        for (const token of data.tokens || []) {
          this.tokens.set(token.token, token);
        }

        for (const invite of data.invites || []) {
          this.invites.set(invite.code, invite);
        }

        console.log(`Loaded ${this.tokens.size} tokens, ${this.invites.size} invites`);
      }
    } catch (err) {
      console.error("Failed to load token store:", err);
    }
  }

  private scheduleSave(): void {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
    this.saveTimeout = setTimeout(() => this.save(), 1000);
  }

  private save(): void {
    try {
      const data: TokenData = {
        tokens: Array.from(this.tokens.values()),
        invites: Array.from(this.invites.values()),
      };
      writeFileSync(this.dataPath, JSON.stringify(data, null, 2));
    } catch (err) {
      console.error("Failed to save token store:", err);
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Token Management
  // ─────────────────────────────────────────────────────────────

  generateToken(): string {
    return randomBytes(32).toString("hex");
  }

  createToken(name: string, createdBy: string, expiresInDays?: number): AgentToken {
    const token: AgentToken = {
      token: this.generateToken(),
      name,
      createdAt: new Date().toISOString(),
      createdBy,
      usageCount: 0,
    };

    if (expiresInDays) {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + expiresInDays);
      token.expiresAt = expiresAt.toISOString();
    }

    this.tokens.set(token.token, token);
    this.scheduleSave();
    return token;
  }

  has(token: string): boolean {
    const t = this.tokens.get(token);
    if (!t) return false;
    if (t.revokedAt) return false;
    if (t.expiresAt && new Date(t.expiresAt) < new Date()) return false;
    return true;
  }

  get(token: string): AgentToken | undefined {
    return this.tokens.get(token);
  }

  recordUsage(token: string, agentId: string): void {
    const t = this.tokens.get(token);
    if (t) {
      t.lastUsedAt = new Date().toISOString();
      t.lastUsedBy = agentId;
      t.usageCount++;
      this.scheduleSave();
    }
  }

  revoke(token: string): boolean {
    const t = this.tokens.get(token);
    if (!t) return false;
    t.revokedAt = new Date().toISOString();
    this.scheduleSave();
    return true;
  }

  delete(token: string): boolean {
    const result = this.tokens.delete(token);
    if (result) this.scheduleSave();
    return result;
  }

  list(): AgentToken[] {
    return Array.from(this.tokens.values());
  }

  listActive(): AgentToken[] {
    const now = new Date();
    return Array.from(this.tokens.values()).filter(t => {
      if (t.revokedAt) return false;
      if (t.expiresAt && new Date(t.expiresAt) < now) return false;
      return true;
    });
  }

  size(): number {
    return this.tokens.size;
  }

  // ─────────────────────────────────────────────────────────────
  // Agent Invite Management
  // ─────────────────────────────────────────────────────────────

  generateInviteCode(): string {
    // 6자리 대문자 + 숫자 코드
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  createInvite(createdBy: string, expiresInMinutes: number = 10): AgentInvite {
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + expiresInMinutes);

    const invite: AgentInvite = {
      code: this.generateInviteCode(),
      createdAt: new Date().toISOString(),
      createdBy,
      expiresAt: expiresAt.toISOString(),
    };

    this.invites.set(invite.code, invite);
    this.scheduleSave();
    return invite;
  }

  validateInvite(code: string): { valid: boolean; error?: string } {
    const invite = this.invites.get(code.toUpperCase());

    if (!invite) {
      return { valid: false, error: "invalid_code" };
    }

    if (invite.usedAt) {
      return { valid: false, error: "already_used" };
    }

    if (new Date(invite.expiresAt) < new Date()) {
      return { valid: false, error: "expired" };
    }

    return { valid: true };
  }

  useInvite(code: string, agentId: string): { token?: AgentToken; error?: string } {
    const validation = this.validateInvite(code);
    if (!validation.valid) {
      return { error: validation.error };
    }

    const invite = this.invites.get(code.toUpperCase())!;

    // Create new token for this agent
    const token = this.createToken(`에이전트: ${agentId}`, invite.createdBy);

    // Mark invite as used
    invite.usedAt = new Date().toISOString();
    invite.usedBy = agentId;
    invite.resultToken = token.token;

    this.scheduleSave();
    return { token };
  }

  getInvite(code: string): AgentInvite | undefined {
    return this.invites.get(code.toUpperCase());
  }

  listInvites(): AgentInvite[] {
    return Array.from(this.invites.values());
  }

  listActiveInvites(): AgentInvite[] {
    const now = new Date();
    return Array.from(this.invites.values()).filter(invite => {
      if (invite.usedAt) return false;
      if (new Date(invite.expiresAt) < now) return false;
      return true;
    });
  }

  deleteInvite(code: string): boolean {
    const result = this.invites.delete(code.toUpperCase());
    if (result) this.scheduleSave();
    return result;
  }

  // Clean up expired invites
  cleanupInvites(): number {
    const now = new Date();
    let removed = 0;

    for (const [code, invite] of this.invites) {
      if (new Date(invite.expiresAt) < now && !invite.usedAt) {
        this.invites.delete(code);
        removed++;
      }
    }

    if (removed > 0) this.scheduleSave();
    return removed;
  }
}
