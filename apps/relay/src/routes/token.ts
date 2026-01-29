import type { FastifyInstance } from "fastify";
import type { TokenStore } from "../store/token-store.js";
import { masterAuthMiddleware } from "../middleware/auth.js";

export function tokenRoutes(app: FastifyInstance, tokenStore: TokenStore) {
  // ─────────────────────────────────────────────────────────────
  // Public: 초대 코드로 에이전트 등록
  // ─────────────────────────────────────────────────────────────

  // 초대 코드 검증 (등록 전 확인용)
  app.get<{ Params: { code: string } }>("/agent/invite/:code", async (request, reply) => {
    const { code } = request.params;
    const validation = tokenStore.validateInvite(code);

    if (!validation.valid) {
      return reply.status(400).send({
        valid: false,
        error: validation.error,
      });
    }

    const invite = tokenStore.getInvite(code);
    return {
      valid: true,
      expiresAt: invite?.expiresAt,
    };
  });

  // 초대 코드로 토큰 발급
  app.post<{ Body: { code: string; agentId: string } }>("/agent/register", async (request, reply) => {
    const { code, agentId } = request.body;

    if (!code || !agentId) {
      return reply.status(400).send({ error: "code and agentId required" });
    }

    const result = tokenStore.useInvite(code, agentId);

    if (result.error) {
      const statusCode = result.error === "invalid_code" ? 404 : 400;
      return reply.status(statusCode).send({ error: result.error });
    }

    app.log.info({ agentId, code }, "Agent registered via invite code");

    return {
      success: true,
      token: result.token!.token,
      message: "에이전트가 성공적으로 등록되었습니다",
    };
  });

  // ─────────────────────────────────────────────────────────────
  // Master-only: 토큰 관리
  // ─────────────────────────────────────────────────────────────

  app.register(async (scopedApp) => {
    scopedApp.addHook("preHandler", masterAuthMiddleware);

    // 토큰 목록 조회
    scopedApp.get("/master/tokens", async (request) => {
      const tokens = tokenStore.list();

      // 토큰 값은 일부만 노출 (보안)
      return tokens.map(t => ({
        ...t,
        token: t.token.substring(0, 8) + "..." + t.token.substring(t.token.length - 4),
        tokenPreview: t.token.substring(0, 8),
        isActive: !t.revokedAt && (!t.expiresAt || new Date(t.expiresAt) > new Date()),
      }));
    });

    // 새 토큰 생성
    scopedApp.post<{ Body: { name: string; expiresInDays?: number } }>("/master/tokens", async (request) => {
      const { name, expiresInDays } = request.body;
      const userId = request.userId!;

      if (!name) {
        throw { statusCode: 400, message: "name required" };
      }

      const token = tokenStore.createToken(name, userId, expiresInDays);

      return {
        success: true,
        token: token.token, // 생성 시에만 전체 토큰 반환
        name: token.name,
        createdAt: token.createdAt,
        expiresAt: token.expiresAt,
      };
    });

    // 토큰 폐기
    scopedApp.post<{ Params: { tokenPrefix: string } }>("/master/tokens/:tokenPrefix/revoke", async (request, reply) => {
      const { tokenPrefix } = request.params;

      // 토큰 prefix로 찾기
      const tokens = tokenStore.list();
      const target = tokens.find(t => t.token.startsWith(tokenPrefix));

      if (!target) {
        return reply.status(404).send({ error: "token_not_found" });
      }

      tokenStore.revoke(target.token);

      return { success: true, message: "토큰이 폐기되었습니다" };
    });

    // 토큰 삭제
    scopedApp.delete<{ Params: { tokenPrefix: string } }>("/master/tokens/:tokenPrefix", async (request, reply) => {
      const { tokenPrefix } = request.params;

      const tokens = tokenStore.list();
      const target = tokens.find(t => t.token.startsWith(tokenPrefix));

      if (!target) {
        return reply.status(404).send({ error: "token_not_found" });
      }

      tokenStore.delete(target.token);

      return { success: true, message: "토큰이 삭제되었습니다" };
    });

    // ─────────────────────────────────────────────────────────────
    // Master-only: 초대 코드 관리
    // ─────────────────────────────────────────────────────────────

    // 초대 코드 목록 조회
    scopedApp.get("/master/invites", async () => {
      return tokenStore.listInvites();
    });

    // 새 초대 코드 생성
    scopedApp.post<{ Body: { expiresInMinutes?: number } }>("/master/invites", async (request) => {
      const { expiresInMinutes = 10 } = request.body || {};
      const userId = request.userId!;

      const invite = tokenStore.createInvite(userId, expiresInMinutes);

      return {
        success: true,
        code: invite.code,
        expiresAt: invite.expiresAt,
        message: `초대 코드가 생성되었습니다. ${expiresInMinutes}분 후 만료됩니다.`,
      };
    });

    // 초대 코드 삭제
    scopedApp.delete<{ Params: { code: string } }>("/master/invites/:code", async (request, reply) => {
      const { code } = request.params;

      if (!tokenStore.deleteInvite(code)) {
        return reply.status(404).send({ error: "invite_not_found" });
      }

      return { success: true, message: "초대 코드가 삭제되었습니다" };
    });

    // 만료된 초대 코드 정리
    scopedApp.post("/master/invites/cleanup", async () => {
      const removed = tokenStore.cleanupInvites();
      return { success: true, removed };
    });
  });
}
