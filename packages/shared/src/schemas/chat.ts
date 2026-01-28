import { z } from "zod";

export const ChoiceSchema = z.object({
  label: z.string(),
  command: z.string(),
});

export const ChatMessageSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  sessionId: z.string().min(1),
  content: z.string(),
  sender: z.enum(["user", "bot"]),
  timestamp: z.string().datetime(),
  status: z.enum(["pending", "running", "success", "error"]).optional(),
  jobId: z.string().optional(),
  choices: z.array(ChoiceSchema).optional(),
});

export type Choice = z.infer<typeof ChoiceSchema>;

export const ChatSessionSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  botId: z.string().min(1),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const SyncRequestSchema = z.object({
  sessionId: z.string().min(1),
  messages: z.array(ChatMessageSchema),
  lastSyncAt: z.string().datetime().optional(),
});

export const SyncResponseSchema = z.object({
  messages: z.array(ChatMessageSchema),
  syncedAt: z.string().datetime(),
});

export type ChatMessage = z.infer<typeof ChatMessageSchema>;
export type ChatSession = z.infer<typeof ChatSessionSchema>;
export type SyncRequest = z.infer<typeof SyncRequestSchema>;
export type SyncResponse = z.infer<typeof SyncResponseSchema>;
