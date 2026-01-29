import { z } from "zod";

// 에이전트가 전송하는 프로젝트 정보
export const AgentProjectInfoSchema = z.object({
  name: z.string(),
  version: z.string().optional(),
  description: z.string().optional(),
  workspacePath: z.string(),
});

export type AgentProjectInfo = z.infer<typeof AgentProjectInfoSchema>;

export const AgentHelloSchema = z.object({
  agentId: z.string().min(1, "agentId is required"),
  token: z.string().min(1, "token is required"),
  capabilities: z.array(z.string()).default([]),
  projectInfo: AgentProjectInfoSchema.optional(), // 프로젝트 정보 (선택)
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
