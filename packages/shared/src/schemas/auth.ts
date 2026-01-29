import { z } from "zod";
import type { UserRole } from "./invite.js";

export const UserTokenSchema = z.object({
  userId: z.string().min(1),
  token: z.string().min(1),
  createdAt: z.string().datetime(),
});

export type UserToken = z.infer<typeof UserTokenSchema>;

export function extractBearerToken(header: string | undefined): string | null {
  if (!header) return null;
  const match = header.match(/^Bearer (.+)$/);
  return match?.[1] ?? null;
}

// Cross-platform UUID generation (works in Node.js 19+ and browsers)
function generateUUID(): string {
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  // Fallback for older environments
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Cross-platform base64 encoding (handles Unicode)
function toBase64(str: string): string {
  // Handle Unicode by encoding to UTF-8 first
  if (typeof TextEncoder !== "undefined") {
    const utf8Bytes = new TextEncoder().encode(str);
    const binaryString = Array.from(utf8Bytes, (byte) => String.fromCharCode(byte)).join("");
    if (typeof btoa === "function") {
      return btoa(binaryString);
    }
  }
  // Node.js fallback
  return Buffer.from(str, "utf-8").toString("base64");
}

// Cross-platform base64 decoding (handles Unicode)
function fromBase64(str: string): string {
  // Decode base64 to UTF-8
  if (typeof TextDecoder !== "undefined" && typeof atob === "function") {
    const binaryString = atob(str);
    const bytes = Uint8Array.from(binaryString, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  // Node.js fallback
  return Buffer.from(str, "base64").toString("utf-8");
}

export interface TokenPayload {
  userId: string;
  nickname: string;
  role: UserRole;
  createdAt: string;
}

// Master (server admin) authentication schemas
export const MasterCredentialsSchema = z.object({
  username: z.string().min(4).max(30),
  passwordHash: z.string(),
  userId: z.string(),
  createdAt: z.string().datetime(),
  lastLoginAt: z.string().datetime().optional(),
  mustChangePassword: z.boolean().optional(), // true = 최초 로그인, 비밀번호 변경 필수
  isDefault: z.boolean().optional(), // true = 기본 계정 (변경 후 삭제됨)
});

export const MasterLoginRequestSchema = z.object({
  username: z.string().min(4).max(30),
  password: z.string().min(8),
});

export const MasterRegisterRequestSchema = z.object({
  setupKey: z.string().optional(), // Optional - only needed if master already exists
  username: z.string().min(4).max(30),
  password: z.string().min(8),
  nickname: z.string().min(1).max(20),
});

export const MasterChangePasswordRequestSchema = z.object({
  currentPassword: z.string().min(1),
  newUsername: z.string().min(4).max(30),
  newPassword: z.string().min(8),
  newNickname: z.string().min(1).max(20).optional(),
});

export type MasterCredentials = z.infer<typeof MasterCredentialsSchema>;
export type MasterChangePasswordRequest = z.infer<typeof MasterChangePasswordRequestSchema>;
export type MasterLoginRequest = z.infer<typeof MasterLoginRequestSchema>;
export type MasterRegisterRequest = z.infer<typeof MasterRegisterRequestSchema>;

export function generateUserToken(): string {
  const userId = generateUUID();
  const token = toBase64(JSON.stringify({ userId, createdAt: new Date().toISOString() }));
  return token;
}

export function generateAuthToken(userId: string, nickname: string, role: UserRole): string {
  const payload: TokenPayload = {
    userId,
    nickname,
    role,
    createdAt: new Date().toISOString(),
  };
  return toBase64(JSON.stringify(payload));
}

export function decodeUserToken(token: string): string | null {
  try {
    const decoded = JSON.parse(fromBase64(token));
    return decoded.userId ?? null;
  } catch {
    return null;
  }
}

export function decodeAuthToken(token: string): TokenPayload | null {
  try {
    const decoded = JSON.parse(fromBase64(token));
    if (decoded.userId && decoded.role) {
      return decoded as TokenPayload;
    }
    // Legacy token format (userId only)
    if (decoded.userId) {
      return {
        userId: decoded.userId,
        nickname: "Anonymous",
        role: "user",
        createdAt: decoded.createdAt ?? new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}
