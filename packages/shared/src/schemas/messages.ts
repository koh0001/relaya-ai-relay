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

// Union of all message types
export const WsMessageSchema = z.discriminatedUnion("type", [
  JobRequestMessageSchema,
  LogMessageSchema,
  JobStatusMessageSchema,
  JobResultMessageSchema,
  HeartbeatMessageSchema,
  ErrorMessageSchema,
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
