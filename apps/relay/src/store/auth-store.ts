import { nanoid } from "nanoid";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcrypt";
import type { User, Invite, MasterCredentials } from "@relaya/shared";

interface AuthStoreData {
  invites: Record<string, Invite>;
  users: Record<string, User>;
  masterCredentials: Record<string, MasterCredentials>;
}

export class AuthStore {
  private invites: Map<string, Invite> = new Map();
  private users: Map<string, User> = new Map();
  private masterCredentials: Map<string, MasterCredentials> = new Map(); // username -> credentials
  private dataFilePath: string;
  private saveTimeout: NodeJS.Timeout | null = null;

  constructor(dataDir: string = "./data") {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.dataFilePath = path.join(dataDir, "auth.json");
    this.load();
  }

  private load(): void {
    try {
      if (fs.existsSync(this.dataFilePath)) {
        const data = JSON.parse(fs.readFileSync(this.dataFilePath, "utf-8")) as AuthStoreData;
        this.invites = new Map(Object.entries(data.invites || {}));
        this.users = new Map(Object.entries(data.users || {}));
        this.masterCredentials = new Map(Object.entries(data.masterCredentials || {}));
        console.log(`Loaded ${this.users.size} users, ${this.invites.size} invites, ${this.masterCredentials.size} masters from disk`);
      }
    } catch (err) {
      console.error("Failed to load auth store:", err);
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
      const data: AuthStoreData = {
        invites: Object.fromEntries(this.invites),
        users: Object.fromEntries(this.users),
        masterCredentials: Object.fromEntries(this.masterCredentials),
      };
      fs.writeFileSync(this.dataFilePath, JSON.stringify(data, null, 2));
    } catch (err) {
      console.error("Failed to save auth store:", err);
    }
  }

  // User methods
  createUser(nickname: string, role: "user" | "admin" | "master", inviteCode?: string): User {
    const user: User = {
      id: crypto.randomUUID(),
      nickname,
      role,
      inviteCode,
      createdAt: new Date().toISOString(),
    };
    this.users.set(user.id, user);
    this.scheduleSave();
    return user;
  }

  getUser(userId: string): User | undefined {
    return this.users.get(userId);
  }

  getUserByNickname(nickname: string): User | undefined {
    return Array.from(this.users.values()).find(u => u.nickname === nickname);
  }

  getAllUsers(): User[] {
    return Array.from(this.users.values());
  }

  hasAdminUser(): boolean {
    return Array.from(this.users.values()).some(u => u.role === "admin");
  }

  hasMasterUser(): boolean {
    return this.masterCredentials.size > 0;
  }

  // Master (server admin) methods
  async createMaster(username: string, password: string, nickname: string): Promise<User> {
    const SALT_ROUNDS = 12;
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Create user with master role
    const user = this.createUser(nickname, "master");

    // Store credentials
    const credentials: MasterCredentials = {
      username,
      passwordHash,
      userId: user.id,
      createdAt: new Date().toISOString(),
    };
    this.masterCredentials.set(username, credentials);
    this.scheduleSave();

    return user;
  }

  getMasterByUsername(username: string): MasterCredentials | undefined {
    return this.masterCredentials.get(username);
  }

  async validateMasterLogin(username: string, password: string): Promise<User | null> {
    const credentials = this.masterCredentials.get(username);
    if (!credentials) return null;

    const isValid = await bcrypt.compare(password, credentials.passwordHash);
    if (!isValid) return null;

    // Update last login time
    credentials.lastLoginAt = new Date().toISOString();
    this.masterCredentials.set(username, credentials);
    this.scheduleSave();

    return this.users.get(credentials.userId) ?? null;
  }

  updateUserRole(userId: string, role: "user" | "admin" | "master"): User | undefined {
    const user = this.users.get(userId);
    if (!user) return undefined;

    user.role = role;
    this.users.set(userId, user);
    this.scheduleSave();
    return user;
  }

  // Invite methods
  createInvite(createdBy: string, expiresInDays?: number, maxUses?: number): Invite {
    const code = nanoid(12);
    const invite: Invite = {
      code,
      createdBy,
      createdAt: new Date().toISOString(),
      expiresAt: expiresInDays
        ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString()
        : undefined,
      maxUses,
      uses: 0,
      isActive: true,
    };
    this.invites.set(code, invite);
    this.scheduleSave();
    return invite;
  }

  getInvite(code: string): Invite | undefined {
    return this.invites.get(code);
  }

  validateInvite(code: string): { valid: boolean; reason?: string } {
    const invite = this.invites.get(code);

    if (!invite) {
      return { valid: false, reason: "invite_not_found" };
    }

    if (!invite.isActive) {
      return { valid: false, reason: "invite_inactive" };
    }

    if (invite.expiresAt && new Date(invite.expiresAt) < new Date()) {
      return { valid: false, reason: "invite_expired" };
    }

    if (invite.maxUses !== undefined && invite.uses >= invite.maxUses) {
      return { valid: false, reason: "invite_max_uses_reached" };
    }

    return { valid: true };
  }

  useInvite(code: string): boolean {
    const invite = this.invites.get(code);
    if (!invite) return false;

    const validation = this.validateInvite(code);
    if (!validation.valid) return false;

    invite.uses += 1;
    this.invites.set(code, invite);
    this.scheduleSave();
    return true;
  }

  deactivateInvite(code: string): boolean {
    const invite = this.invites.get(code);
    if (!invite) return false;

    invite.isActive = false;
    this.invites.set(code, invite);
    this.scheduleSave();
    return true;
  }

  getAllInvites(): Invite[] {
    return Array.from(this.invites.values());
  }

  getActiveInvites(): Invite[] {
    return Array.from(this.invites.values()).filter(inv => {
      if (!inv.isActive) return false;
      if (inv.expiresAt && new Date(inv.expiresAt) < new Date()) return false;
      if (inv.maxUses !== undefined && inv.uses >= inv.maxUses) return false;
      return true;
    });
  }
}
