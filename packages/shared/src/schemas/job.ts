import { z } from "zod";
import { PermissionConfigSchema } from "./dev-job.js";

export const JobStatusEnum = z.enum([
  "pending",
  "running",
  "succeeded",
  "failed",
  "cancelled",
]);

export type JobStatus = z.infer<typeof JobStatusEnum>;

export const JobSchema = z.object({
  id: z.string().min(1),
  agentId: z.string().min(1),
  projectId: z.string().min(1),
  commandId: z.string().min(1),
  args: z.array(z.string()).default([]),
  status: JobStatusEnum,
  permissions: PermissionConfigSchema.optional(), // 프로젝트 권한 정보
  createdAt: z.string().datetime(),
  startedAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  exitCode: z.number().int().optional(),
  error: z.string().optional(),
});

export type Job = z.infer<typeof JobSchema>;

export const CreateJobRequestSchema = z.object({
  agentId: z.string().min(1),
  projectId: z.string().min(1),
  commandId: z.string().min(1),
  args: z.array(z.string()).default([]),
  permissions: PermissionConfigSchema.optional(), // 권한 정보 (옵션)
});

export type CreateJobRequest = z.infer<typeof CreateJobRequestSchema>;
