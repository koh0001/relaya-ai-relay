import { nanoid } from "nanoid";
import fs from "node:fs";
import path from "node:path";
import type { ChatMessage, ChatSession } from "@relaya/shared";

interface StoreData {
  messages: Record<string, ChatMessage>;
  sessions: Record<string, ChatSession>;
  sessionMessages: Record<string, string[]>;
  userSessions: Record<string, string[]>;
}

export class MessageStore {
  private messages: Map<string, ChatMessage> = new Map();
  private sessions: Map<string, ChatSession> = new Map();
  private sessionMessages: Map<string, string[]> = new Map(); // sessionId -> messageIds
  private userSessions: Map<string, string[]> = new Map(); // userId -> sessionIds
  private dataFilePath: string;
  private saveTimeout: NodeJS.Timeout | null = null;

  constructor(dataDir: string = "./data") {
    // Ensure data directory exists
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.dataFilePath = path.join(dataDir, "messages.json");
    this.load();
  }

  private load(): void {
    try {
      if (fs.existsSync(this.dataFilePath)) {
        const data = JSON.parse(fs.readFileSync(this.dataFilePath, "utf-8")) as StoreData;
        this.messages = new Map(Object.entries(data.messages || {}));
        this.sessions = new Map(Object.entries(data.sessions || {}));
        this.sessionMessages = new Map(Object.entries(data.sessionMessages || {}));
        this.userSessions = new Map(Object.entries(data.userSessions || {}));
        console.log(`Loaded ${this.sessions.size} sessions, ${this.messages.size} messages from disk`);
      }
    } catch (err) {
      console.error("Failed to load message store:", err);
    }
  }

  private scheduleSave(): void {
    // Debounce saves to avoid too many disk writes
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
    this.saveTimeout = setTimeout(() => this.save(), 1000);
  }

  private save(): void {
    try {
      const data: StoreData = {
        messages: Object.fromEntries(this.messages),
        sessions: Object.fromEntries(this.sessions),
        sessionMessages: Object.fromEntries(this.sessionMessages),
        userSessions: Object.fromEntries(this.userSessions),
      };
      fs.writeFileSync(this.dataFilePath, JSON.stringify(data, null, 2));
    } catch (err) {
      console.error("Failed to save message store:", err);
    }
  }

  createSession(userId: string, botId: string): ChatSession {
    const session: ChatSession = {
      id: `ses-${nanoid(12)}`,
      userId,
      botId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.sessions.set(session.id, session);

    const userSessions = this.userSessions.get(userId) ?? [];
    userSessions.push(session.id);
    this.userSessions.set(userId, userSessions);

    this.scheduleSave();
    return session;
  }

  getSession(sessionId: string): ChatSession | undefined {
    return this.sessions.get(sessionId);
  }

  getUserSessions(userId: string): ChatSession[] {
    const sessionIds = this.userSessions.get(userId) ?? [];
    return sessionIds.map(id => this.sessions.get(id)!).filter(Boolean);
  }

  addMessage(sessionId: string, message: Omit<ChatMessage, "id">): ChatMessage {
    const fullMessage: ChatMessage = {
      ...message,
      id: `msg-${nanoid(12)}`,
    };
    this.messages.set(fullMessage.id, fullMessage);

    const msgIds = this.sessionMessages.get(sessionId) ?? [];
    msgIds.push(fullMessage.id);
    this.sessionMessages.set(sessionId, msgIds);

    // Update session's updatedAt
    const session = this.sessions.get(sessionId);
    if (session) {
      session.updatedAt = new Date().toISOString();
      this.sessions.set(sessionId, session);
    }

    this.scheduleSave();
    return fullMessage;
  }

  getSessionMessages(sessionId: string): ChatMessage[] {
    const msgIds = this.sessionMessages.get(sessionId) ?? [];
    return msgIds.map(id => this.messages.get(id)!).filter(Boolean);
  }

  /**
   * 최근 N개의 메시지만 조회 (메모리 효율성 향상)
   */
  getRecentSessionMessages(sessionId: string, limit: number): ChatMessage[] {
    const msgIds = this.sessionMessages.get(sessionId) ?? [];
    const recentIds = msgIds.slice(-limit);
    return recentIds.map(id => this.messages.get(id)!).filter(Boolean);
  }

  syncMessages(sessionId: string, messages: ChatMessage[]): ChatMessage[] {
    let hasChanges = false;

    for (const msg of messages) {
      if (!this.messages.has(msg.id)) {
        this.messages.set(msg.id, msg);
        const msgIds = this.sessionMessages.get(sessionId) ?? [];
        if (!msgIds.includes(msg.id)) {
          msgIds.push(msg.id);
          this.sessionMessages.set(sessionId, msgIds);
        }
        hasChanges = true;
      }
    }

    // Update session's updatedAt
    const session = this.sessions.get(sessionId);
    if (session) {
      session.updatedAt = new Date().toISOString();
      this.sessions.set(sessionId, session);
    }

    if (hasChanges) {
      this.scheduleSave();
    }

    return this.getSessionMessages(sessionId);
  }

  /**
   * Find message by jobId and update its content and status
   */
  updateMessageByJobId(jobId: string, updates: { content?: string; status?: "pending" | "running" | "success" | "error" }): ChatMessage | null {
    for (const [id, msg] of this.messages) {
      if (msg.jobId === jobId) {
        const updatedMsg: ChatMessage = { ...msg, ...updates };
        this.messages.set(id, updatedMsg);
        this.scheduleSave();
        return updatedMsg;
      }
    }
    return null;
  }

  /**
   * Get message by jobId
   */
  getMessageByJobId(jobId: string): ChatMessage | null {
    for (const msg of this.messages.values()) {
      if (msg.jobId === jobId) {
        return msg;
      }
    }
    return null;
  }
}
