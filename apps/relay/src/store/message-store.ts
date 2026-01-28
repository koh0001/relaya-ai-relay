import { nanoid } from "nanoid";
import type { ChatMessage, ChatSession } from "@relaya/shared";

export class MessageStore {
  private messages: Map<string, ChatMessage> = new Map();
  private sessions: Map<string, ChatSession> = new Map();
  private sessionMessages: Map<string, string[]> = new Map(); // sessionId -> messageIds
  private userSessions: Map<string, string[]> = new Map(); // userId -> sessionIds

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

    return fullMessage;
  }

  getSessionMessages(sessionId: string): ChatMessage[] {
    const msgIds = this.sessionMessages.get(sessionId) ?? [];
    return msgIds.map(id => this.messages.get(id)!).filter(Boolean);
  }

  syncMessages(sessionId: string, messages: ChatMessage[]): ChatMessage[] {
    for (const msg of messages) {
      if (!this.messages.has(msg.id)) {
        this.messages.set(msg.id, msg);
        const msgIds = this.sessionMessages.get(sessionId) ?? [];
        if (!msgIds.includes(msg.id)) {
          msgIds.push(msg.id);
          this.sessionMessages.set(sessionId, msgIds);
        }
      }
    }

    // Update session's updatedAt
    const session = this.sessions.get(sessionId);
    if (session) {
      session.updatedAt = new Date().toISOString();
      this.sessions.set(sessionId, session);
    }

    return this.getSessionMessages(sessionId);
  }
}
