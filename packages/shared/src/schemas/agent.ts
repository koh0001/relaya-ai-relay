import { z } from "zod";

export const AgentHelloSchema = z.object({
  agentId: z.string().min(1, "agentId is required"),
  token: z.string().min(1, "token is required"),
  capabilities: z.array(z.string()).default([]),
});

export type AgentHello = z.infer<typeof AgentHelloSchema>;

export const AgentInfoSchema = z.object({
  agentId: z.string(),
  status: z.enum(["online", "offline", "busy"]),
  capabilities: z.array(z.string()),
  connectedAt: z.string().datetime().optional(),
  currentJobId: z.string().optional(),
});

export type AgentInfo = z.infer<typeof AgentInfoSchema>;
