import { z } from "zod";
import { JobStatusEnum } from "./job.js";
import { PermissionConfigSchema } from "./dev-job.js";

// Relay -> Agent: Execute job
export const JobRequestMessageSchema = z.object({
  type: z.literal("job_request"),
  jobId: z.string().min(1),
  commandId: z.string().min(1),
  args: z.array(z.string()).default([]),
  workspaceRoot: z.string().min(1),
  permissions: PermissionConfigSchema.optional(), // 프로젝트 권한 정보
});

export type JobRequestMessage = z.infer<typeof JobRequestMessageSchema>;

// Agent -> Relay: Log output
export const LogMessageSchema = z.object({
  type: z.literal("log"),
  jobId: z.string().min(1),
  stream: z.enum(["stdout", "stderr"]),
  data: z.string(),
  timestamp: z.string().datetime(),
});

export type LogMessage = z.infer<typeof LogMessageSchema>;

// Agent -> Relay: Status update
export const JobStatusMessageSchema = z.object({
  type: z.literal("job_status"),
  jobId: z.string().min(1),
  status: JobStatusEnum,
});

export type JobStatusMessage = z.infer<typeof JobStatusMessageSchema>;

// Agent -> Relay: Job complete
export const JobResultMessageSchema = z.object({
  type: z.literal("job_result"),
  jobId: z.string().min(1),
  exitCode: z.number().int(),
  duration: z.number().int().optional(),
  error: z.string().optional(),
});

export type JobResultMessage = z.infer<typeof JobResultMessageSchema>;

// Agent -> Relay: Heartbeat
export const HeartbeatMessageSchema = z.object({
  type: z.literal("heartbeat"),
  agentId: z.string().min(1),
  timestamp: z.string().datetime(),
});

export type HeartbeatMessage = z.infer<typeof HeartbeatMessageSchema>;

// Error message
export const ErrorMessageSchema = z.object({
  type: z.literal("error"),
  code: z.string(),
  message: z.string(),
  jobId: z.string().optional(),
});

export type ErrorMessage = z.infer<typeof ErrorMessageSchema>;

// Relay -> Agent: File read request
export const FileReadRequestMessageSchema = z.object({
  type: z.literal("file_read_request"),
  requestId: z.string().min(1),
  filePath: z.string().min(1),
  encoding: z.enum(["utf-8", "base64"]).default("utf-8"),
});

export type FileReadRequestMessage = z.infer<typeof FileReadRequestMessageSchema>;

// Relay -> Agent: Dev job request (Claude Code execution)
export const DevJobRequestMessageSchema = z.object({
  type: z.literal("dev_job_request"),
  jobId: z.string().min(1),
  prompt: z.string().min(1),
  workspaceRoot: z.string().min(1),
  permissions: PermissionConfigSchema.optional(),
  skillName: z.string().optional(), // 명시적으로 지정된 스킬
});

export type DevJobRequestMessage = z.infer<typeof DevJobRequestMessageSchema>;

// Agent -> Relay: Dev job progress
export const DevJobProgressMessageSchema = z.object({
  type: z.literal("dev_job_progress"),
  jobId: z.string().min(1),
  progressType: z.enum(["status", "text", "file_changed"]),
  message: z.string().optional(),
  content: z.string().optional(),
  filePath: z.string().optional(),
});

export type DevJobProgressMessage = z.infer<typeof DevJobProgressMessageSchema>;

// Agent -> Relay: Dev job result
export const DevJobResultMessageSchema = z.object({
  type: z.literal("dev_job_result"),
  jobId: z.string().min(1),
  success: z.boolean(),
  filesChanged: z.array(z.string()).default([]),
  summary: z.string(),
  error: z.string().optional(),
});

export type DevJobResultMessage = z.infer<typeof DevJobResultMessageSchema>;

// Agent -> Relay: File read response
export const FileReadResponseMessageSchema = z.object({
  type: z.literal("file_read_response"),
  requestId: z.string().min(1),
  success: z.boolean(),
  content: z.string().optional(),
  error: z.string().optional(),
  encoding: z.enum(["utf-8", "base64"]).optional(),
  size: z.number().optional(),
});

export type FileReadResponseMessage = z.infer<typeof FileReadResponseMessageSchema>;

// Union of all message types
export const WsMessageSchema = z.discriminatedUnion("type", [
  JobRequestMessageSchema,
  LogMessageSchema,
  JobStatusMessageSchema,
  JobResultMessageSchema,
  HeartbeatMessageSchema,
  ErrorMessageSchema,
  FileReadRequestMessageSchema,
  FileReadResponseMessageSchema,
  DevJobRequestMessageSchema,
  DevJobProgressMessageSchema,
  DevJobResultMessageSchema,
]);

export type WsMessage = z.infer<typeof WsMessageSchema>;

// Helper to parse incoming messages
export function parseWsMessage(data: string): z.SafeParseReturnType<unknown, WsMessage> {
  try {
    const json = JSON.parse(data);
    return WsMessageSchema.safeParse(json);
  } catch {
    return {
      success: false,
      error: new z.ZodError([
        {
          code: "custom",
          message: "Invalid JSON",
          path: [],
        },
      ]),
    };
  }
}
