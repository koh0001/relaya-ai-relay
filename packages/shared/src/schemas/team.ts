import { z } from "zod";

// Team member roles
export const TeamRoleEnum = z.enum(["owner", "admin", "member"]);
export type TeamRole = z.infer<typeof TeamRoleEnum>;

// Team member
export const TeamMemberSchema = z.object({
  userId: z.string().min(1),
  role: TeamRoleEnum,
  joinedAt: z.string().datetime(),
});

export type TeamMember = z.infer<typeof TeamMemberSchema>;

// Team
export const TeamSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(50),
  description: z.string().max(200).optional(),
  ownerId: z.string().min(1),
  members: z.array(TeamMemberSchema),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Team = z.infer<typeof TeamSchema>;

// Create team request
export const CreateTeamRequestSchema = z.object({
  name: z.string().min(1).max(50),
  description: z.string().max(200).optional(),
});

export type CreateTeamRequest = z.infer<typeof CreateTeamRequestSchema>;

// Invite to team request
export const TeamInviteRequestSchema = z.object({
  userId: z.string().min(1),
  role: TeamRoleEnum.default("member"),
});

export type TeamInviteRequest = z.infer<typeof TeamInviteRequestSchema>;

// Team with user info for API responses
export const TeamWithMemberInfoSchema = TeamSchema.extend({
  memberCount: z.number(),
  projectCount: z.number().optional(),
  userRole: TeamRoleEnum.optional(), // Current user's role in this team
});

export type TeamWithMemberInfo = z.infer<typeof TeamWithMemberInfoSchema>;

// Team-Agent assignment
export const TeamAgentSchema = z.object({
  teamId: z.string().min(1),
  agentId: z.string().min(1),
  assignedBy: z.string().min(1), // master userId
  assignedAt: z.string().datetime(),
});

export type TeamAgent = z.infer<typeof TeamAgentSchema>;

// Agent with team assignments for API response
export const AgentWithTeamsSchema = z.object({
  agentId: z.string().min(1),
  name: z.string().optional(),
  teams: z.array(z.object({
    teamId: z.string(),
    teamName: z.string(),
    assignedAt: z.string().datetime(),
  })),
});

export type AgentWithTeams = z.infer<typeof AgentWithTeamsSchema>;
