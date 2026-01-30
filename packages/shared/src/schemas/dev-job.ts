import { z } from "zod";

// Tool types available in Claude Agent SDK
export const ToolTypeEnum = z.enum([
  "Read",
  "Edit",
  "Write",
  "Bash",
  "Glob",
  "Grep",
  "WebSearch",
  "WebFetch",
]);

export type ToolType = z.infer<typeof ToolTypeEnum>;

// Permission configuration for projects
export const PermissionConfigSchema = z.object({
  allowedTools: z.array(ToolTypeEnum).default(["Read", "Edit", "Write"]),
  bashCommands: z.array(z.string()).default(["build", "test", "lint"]),
});

export type PermissionConfig = z.infer<typeof PermissionConfigSchema>;

// Project source types
export const GitSourceSchema = z.object({
  type: z.literal("git"),
  url: z.string().url(),
  branch: z.string().default("main"),
});

export const LocalSourceSchema = z.object({
  type: z.literal("local"),
  path: z.string().min(1),
});

export const ProjectSourceSchema = z.discriminatedUnion("type", [
  GitSourceSchema,
  LocalSourceSchema,
]);

export type ProjectSource = z.infer<typeof ProjectSourceSchema>;

// Project configuration
export const ProjectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  teamId: z.string().min(1).optional(), // Team that owns this project
  agentId: z.string().min(1).optional(), // Agent assigned to this project
  source: ProjectSourceSchema,
  permissions: PermissionConfigSchema.optional(),
  createdAt: z.string().datetime(),
  createdBy: z.string().min(1),
  updatedAt: z.string().datetime(),
});

export type Project = z.infer<typeof ProjectSchema>;

// Schema for creating a new project
export const CreateProjectSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  teamId: z.string().min(1).optional(),
  agentId: z.string().min(1).optional(),
  source: ProjectSourceSchema,
  permissions: PermissionConfigSchema.optional(),
});

export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;

// Schema for updating a project
export const UpdateProjectSchema = CreateProjectSchema.partial();

export type UpdateProjectInput = z.infer<typeof UpdateProjectSchema>;

// Dev job status
export const DevJobStatusEnum = z.enum([
  "pending",
  "cloning",
  "analyzing",
  "working",
  "committing",
  "done",
  "error",
]);

export type DevJobStatus = z.infer<typeof DevJobStatusEnum>;

// Dev job progress event
export const DevJobProgressSchema = z.object({
  type: z.enum(["status", "text", "file_changed"]),
  message: z.string().optional(),
  content: z.string().optional(),
  filePath: z.string().optional(),
});

export type DevJobProgress = z.infer<typeof DevJobProgressSchema>;

// Dev job result
export const DevJobResultSchema = z.object({
  success: z.boolean(),
  filesChanged: z.array(z.string()).default([]),
  branch: z.string().optional(),
  prUrl: z.string().url().optional(),
  summary: z.string(),
});

export type DevJobResult = z.infer<typeof DevJobResultSchema>;

// Dev job (extends regular job)
export const DevJobSchema = z.object({
  id: z.string().min(1),
  agentId: z.string().min(1),
  projectId: z.string().min(1),
  prompt: z.string().min(1),
  status: DevJobStatusEnum,
  createdAt: z.string().datetime(),
  startedAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  result: DevJobResultSchema.optional(),
  error: z.string().optional(),
});

export type DevJob = z.infer<typeof DevJobSchema>;

// Create dev job request
export const CreateDevJobRequestSchema = z.object({
  agentId: z.string().min(1),
  projectId: z.string().min(1),
  prompt: z.string().min(1),
});

export type CreateDevJobRequest = z.infer<typeof CreateDevJobRequestSchema>;

// Message classification result
export const MessageTypeEnum = z.enum([
  "simple_command", // build, test, lint
  "dev_request", // Claude Code development task
  "chat", // General conversation
]);

export type MessageType = z.infer<typeof MessageTypeEnum>;

export const ClassifiedMessageSchema = z.object({
  type: MessageTypeEnum,
  commandId: z.string().optional(), // For simple_command
  prompt: z.string().optional(), // For dev_request
  skillName: z.string().optional(), // For dev_request with explicit skill
  originalMessage: z.string(),
});

export type ClassifiedMessage = z.infer<typeof ClassifiedMessageSchema>;
