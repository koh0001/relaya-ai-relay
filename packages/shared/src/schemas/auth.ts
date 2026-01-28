import { z } from "zod";
import { randomUUID } from "crypto";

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

export function generateUserToken(): string {
  const userId = randomUUID();
  const token = Buffer.from(JSON.stringify({ userId, createdAt: new Date().toISOString() })).toString("base64");
  return token;
}

export function decodeUserToken(token: string): string | null {
  try {
    const decoded = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
    return decoded.userId ?? null;
  } catch {
    return null;
  }
}
