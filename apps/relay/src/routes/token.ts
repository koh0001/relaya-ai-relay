import type { FastifyInstance } from "fastify";
import type { TokenStore } from "../store/index.js";

export function tokenRoutes(app: FastifyInstance, tokenStore: TokenStore) {
  // 토큰 등록 (에이전트 setup wizard에서 호출)
  app.post("/api/tokens/register", async (request, reply) => {
    const { token, agentId } = request.body as { token: string; agentId: string };

    if (!token || !agentId) {
      return reply.status(400).send({ error: "token and agentId required" });
    }

    tokenStore.add(token);
    app.log.info({ agentId }, "Token registered for agent");
    return { success: true, message: "Token registered" };
  });
}
