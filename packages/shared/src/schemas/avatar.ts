import { z } from "zod";

export const EmojiAvatarSchema = z.object({
  type: z.literal("emoji"),
  value: z.string().min(1),
});

export const UrlAvatarSchema = z.object({
  type: z.literal("url"),
  value: z.string().url(),
});

export const FileAvatarSchema = z.object({
  type: z.literal("file"),
  value: z.string().startsWith("data:image/"),
});

export const AvatarSchema = z.discriminatedUnion("type", [
  EmojiAvatarSchema,
  UrlAvatarSchema,
  FileAvatarSchema,
]);

export type Avatar = z.infer<typeof AvatarSchema>;
export type EmojiAvatar = z.infer<typeof EmojiAvatarSchema>;
export type UrlAvatar = z.infer<typeof UrlAvatarSchema>;
export type FileAvatar = z.infer<typeof FileAvatarSchema>;

// Helper for backward compatibility with string emoji
export function normalizeAvatar(avatar: string | Avatar): Avatar {
  if (typeof avatar === "string") {
    return { type: "emoji", value: avatar };
  }
  return avatar;
}
