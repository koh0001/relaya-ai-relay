import { z } from "zod";

// Nickname validation - allows Korean, English, numbers, some symbols, and emojis
const DANGEROUS_CHARS = /[<>"'&]/;

export const NicknameSchema = z
  .string()
  .min(2, "닉네임은 최소 2자 이상이어야 합니다")
  .max(20, "닉네임은 최대 20자까지 가능합니다")
  .refine((val) => !DANGEROUS_CHARS.test(val), {
    message: "닉네임에 특수문자(<, >, \", ', &)는 사용할 수 없습니다",
  });

// User roles: master (server admin) > admin (team admin) > user
export const UserRoleSchema = z.enum(["user", "admin", "master"]);

export const UserSchema = z.object({
  id: z.string().min(1),
  nickname: NicknameSchema,
  role: UserRoleSchema,
  inviteCode: z.string().optional(), // Admin users don't have invite code
  createdAt: z.string().datetime(),
});

export const InviteSchema = z.object({
  code: z.string().min(1),
  createdBy: z.string().min(1), // Admin user ID
  createdAt: z.string().datetime(),
  expiresAt: z.string().datetime().optional(),
  maxUses: z.number().int().positive().optional(),
  uses: z.number().int().nonnegative().default(0),
  isActive: z.boolean().default(true),
  targetRole: z.enum(["user", "admin"]).default("user"), // 초대받는 사용자의 역할
});

// Request schemas
export const JoinRequestSchema = z.object({
  inviteCode: z.string().min(1),
  nickname: NicknameSchema,
});

export const AdminRegisterRequestSchema = z.object({
  apiKey: z.string().min(1),
  nickname: NicknameSchema,
});

export const CreateInviteRequestSchema = z.object({
  expiresInDays: z.number().int().positive().optional(),
  maxUses: z.number().int().positive().optional(),
  targetRole: z.enum(["user", "admin"]).optional(), // 기본값: user
});

// Response schemas
export const InviteValidationResponseSchema = z.object({
  valid: z.boolean(),
  expiresAt: z.string().datetime().optional(),
});

export const JoinResponseSchema = z.object({
  token: z.string(),
  userId: z.string(),
  nickname: z.string(),
  role: UserRoleSchema,
});

export const CreateInviteResponseSchema = z.object({
  code: z.string(),
  url: z.string(),
  expiresAt: z.string().datetime().optional(),
});

// Types
export type User = z.infer<typeof UserSchema>;
export type UserRole = z.infer<typeof UserRoleSchema>;
export type Invite = z.infer<typeof InviteSchema>;
export type JoinRequest = z.infer<typeof JoinRequestSchema>;
export type AdminRegisterRequest = z.infer<typeof AdminRegisterRequestSchema>;
export type CreateInviteRequest = z.infer<typeof CreateInviteRequestSchema>;
export type InviteValidationResponse = z.infer<typeof InviteValidationResponseSchema>;
export type JoinResponse = z.infer<typeof JoinResponseSchema>;
export type CreateInviteResponse = z.infer<typeof CreateInviteResponseSchema>;

// Helper to validate nickname
export function validateNickname(nickname: string): { valid: boolean; error?: string } {
  const result = NicknameSchema.safeParse(nickname);
  if (result.success) {
    return { valid: true };
  }
  return { valid: false, error: result.error.errors[0]?.message };
}
