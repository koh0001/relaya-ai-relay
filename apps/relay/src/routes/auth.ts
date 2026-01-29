import type { FastifyInstance } from "fastify";
import type { AuthStore } from "../store/auth-store.js";
import type { ConfigStore } from "../store/config-store.js";
import {
  JoinRequestSchema,
  AdminRegisterRequestSchema,
  CreateInviteRequestSchema,
  MasterRegisterRequestSchema,
  MasterLoginRequestSchema,
  generateAuthToken,
  extractBearerToken,
  decodeAuthToken,
} from "@relaya/shared";
import { getOrCreateSetupKey } from "./setup.js";
import { localhostOnly } from "../middleware/localhost-only.js";
import { adminAuthMiddleware } from "../middleware/auth.js";

const ADMIN_API_KEY = process.env.ADMIN_API_KEY || "admin-secret-key";

export function authRoutes(app: FastifyInstance, authStore: AuthStore, configStore?: ConfigStore) {
  // Check if invite code is valid (public)
  app.get<{ Params: { code: string } }>("/invites/:code", async (request, reply) => {
    const { code } = request.params;
    const validation = authStore.validateInvite(code);
    const invite = authStore.getInvite(code);

    return {
      valid: validation.valid,
      expiresAt: invite?.expiresAt,
    };
  });

  // Join with invite code (public)
  app.post("/auth/join", async (request, reply) => {
    const parseResult = JoinRequestSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: "invalid_request",
        details: parseResult.error.errors,
      });
    }

    const { inviteCode, nickname } = parseResult.data;

    // Validate invite
    const validation = authStore.validateInvite(inviteCode);
    if (!validation.valid) {
      return reply.status(400).send({
        error: validation.reason,
      });
    }

    // Get invite to check targetRole
    const invite = authStore.getInvite(inviteCode);
    const targetRole = invite?.targetRole || "user";

    // Use the invite
    authStore.useInvite(inviteCode);

    // Create user with appropriate role
    const user = authStore.createUser(nickname, targetRole, inviteCode);

    // Generate token
    const token = generateAuthToken(user.id, user.nickname, user.role);

    return {
      token,
      userId: user.id,
      nickname: user.nickname,
      role: user.role,
    };
  });

  // Register as admin (requires API key) - deprecated, use master/register
  app.post("/admin/register", async (request, reply) => {
    const parseResult = AdminRegisterRequestSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: "invalid_request",
        details: parseResult.error.errors,
      });
    }

    const { apiKey, nickname } = parseResult.data;

    // Validate API key
    if (apiKey !== ADMIN_API_KEY) {
      return reply.status(401).send({ error: "invalid_api_key" });
    }

    // Create admin user
    const user = authStore.createUser(nickname, "admin");

    // Generate token
    const token = generateAuthToken(user.id, user.nickname, user.role);

    return {
      token,
      userId: user.id,
      nickname: user.nickname,
      role: user.role,
    };
  });

  // Register as master (localhost only, first registration doesn't need key)
  app.post("/master/register", { preHandler: localhostOnly }, async (request, reply) => {
    const parseResult = MasterRegisterRequestSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: "invalid_request",
        details: parseResult.error.errors,
      });
    }

    const { setupKey, username, password, nickname } = parseResult.data;

    // Check if this is the first master registration
    const hasMaster = authStore.hasMasterUser();

    if (hasMaster) {
      // If master already exists, registration is not allowed
      // (only master can invite other users via invite codes)
      return reply.status(403).send({ error: "master_already_exists" });
    }

    // Check if username already exists
    if (authStore.getMasterByUsername(username)) {
      return reply.status(400).send({ error: "username_already_exists" });
    }

    // Create master user with password
    const user = await authStore.createMaster(username, password, nickname);

    // Generate token
    const token = generateAuthToken(user.id, user.nickname, user.role);

    return {
      token,
      userId: user.id,
      nickname: user.nickname,
      role: user.role,
    };
  });

  // Master login
  app.post("/master/login", async (request, reply) => {
    const parseResult = MasterLoginRequestSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: "invalid_request",
        details: parseResult.error.errors,
      });
    }

    const { username, password } = parseResult.data;

    const result = await authStore.validateMasterLogin(username, password);
    if (!result) {
      return reply.status(401).send({ error: "invalid_credentials" });
    }

    const { user, mustChangePassword } = result;

    // Generate token
    const token = generateAuthToken(user.id, user.nickname, user.role);

    return {
      token,
      userId: user.id,
      nickname: user.nickname,
      role: user.role,
      mustChangePassword,
      currentUsername: username, // 비밀번호 변경 시 필요
    };
  });

  // Master password change (required for default account)
  app.post("/master/change-password", async (request, reply) => {
    const { currentUsername, currentPassword, newUsername, newPassword, newNickname } = request.body as {
      currentUsername: string;
      currentPassword: string;
      newUsername: string;
      newPassword: string;
      newNickname?: string;
    };

    if (!currentUsername || !currentPassword || !newUsername || !newPassword) {
      return reply.status(400).send({ error: "missing_required_fields" });
    }

    if (newUsername.length < 4 || newPassword.length < 8) {
      return reply.status(400).send({ error: "invalid_credentials_format" });
    }

    const result = await authStore.changeMasterPassword(
      currentUsername,
      currentPassword,
      newUsername,
      newPassword,
      newNickname
    );

    if (!result.success) {
      return reply.status(400).send({ error: result.error });
    }

    // Generate new token with updated info
    const user = result.user!;
    const token = generateAuthToken(user.id, user.nickname, user.role);

    return {
      success: true,
      token,
      userId: user.id,
      nickname: user.nickname,
      role: user.role,
    };
  });

  // Check if master exists (for UI to show login vs register vs waiting)
  app.get("/master/status", async (request) => {
    const hasMaster = authStore.hasMasterUser();
    const isSetupComplete = authStore.isMasterSetupComplete();

    // Check if this is a localhost request
    const ip = request.ip;
    const isLocalhost =
      ip === "127.0.0.1" ||
      ip === "::1" ||
      ip === "::ffff:127.0.0.1" ||
      ip === "localhost";

    return {
      hasMaster,
      isSetupComplete,
      canSetup: !hasMaster && isLocalhost,
      isLocalhost,
    };
  });

  // Admin routes (require admin or master token)
  app.register(async function (adminApp) {
    // Admin auth middleware - accepts both admin and master roles
    adminApp.addHook("preHandler", adminAuthMiddleware);

    // Create invite link
    adminApp.post("/admin/invites", async (request, reply) => {
      const parseResult = CreateInviteRequestSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: "invalid_request",
          details: parseResult.error.errors,
        });
      }

      const { expiresInDays, maxUses, targetRole } = parseResult.data;
      const userId = request.userId!;

      const invite = authStore.createInvite(userId, expiresInDays, maxUses, targetRole || "user");

      // Generate URL (use environment variable for base URL in production)
      const baseUrl = process.env.WEB_BASE_URL || "http://localhost:5173";
      const url = `${baseUrl}/join/${invite.code}`;

      return reply.status(201).send({
        code: invite.code,
        url,
        expiresAt: invite.expiresAt,
      });
    });

    // List all invites
    adminApp.get("/admin/invites", async () => {
      return authStore.getAllInvites();
    });

    // Deactivate invite
    adminApp.delete<{ Params: { code: string } }>("/admin/invites/:code", async (request, reply) => {
      const { code } = request.params;
      const success = authStore.deactivateInvite(code);

      if (!success) {
        return reply.status(404).send({ error: "invite_not_found" });
      }

      return { success: true };
    });

    // List all users
    adminApp.get("/admin/users", async () => {
      return authStore.getAllUsers();
    });

    // Update user role
    adminApp.patch<{ Params: { userId: string }; Body: { role: "user" | "admin" } }>(
      "/admin/users/:userId/role",
      async (request, reply) => {
        const { userId } = request.params;
        const { role } = request.body;

        if (!["user", "admin"].includes(role)) {
          return reply.status(400).send({ error: "invalid_role" });
        }

        const user = authStore.updateUserRole(userId, role);
        if (!user) {
          return reply.status(404).send({ error: "user_not_found" });
        }

        return user;
      }
    );

    // Save AI config (API key)
    adminApp.post<{ Body: { apiKey: string } }>("/admin/config/ai", async (request, reply) => {
      if (!configStore) {
        return reply.status(500).send({ error: "config_store_not_available" });
      }

      const { apiKey } = request.body || {};

      if (!apiKey || typeof apiKey !== "string") {
        return reply.status(400).send({ error: "missing_api_key" });
      }

      // Basic validation: Anthropic API keys start with sk-ant-api
      if (!apiKey.startsWith("sk-ant-api") || apiKey.length < 40) {
        return reply.status(400).send({ error: "invalid_api_key_format" });
      }

      configStore.setApiKey(apiKey);

      return { success: true, source: "admin" };
    });

    // Get AI status
    adminApp.get("/admin/config/ai", async (request, reply) => {
      if (!configStore) {
        return reply.status(500).send({ error: "config_store_not_available" });
      }

      const source = configStore.getAiSource();
      return {
        aiEnabled: configStore.hasApiKey(),
        source,
        commandMode: !configStore.hasApiKey(),
      };
    });
  });

  // Get current user info (requires any valid token)
  app.get("/auth/me", async (request, reply) => {
    const token = extractBearerToken(request.headers.authorization);
    if (!token) {
      return reply.status(401).send({ error: "missing_token" });
    }

    const payload = decodeAuthToken(token);
    if (!payload) {
      return reply.status(401).send({ error: "invalid_token" });
    }

    const user = authStore.getUser(payload.userId);
    if (!user) {
      // Return from token if user not in store (backward compatibility)
      return {
        userId: payload.userId,
        nickname: payload.nickname,
        role: payload.role,
      };
    }

    return {
      userId: user.id,
      nickname: user.nickname,
      role: user.role,
    };
  });
}
