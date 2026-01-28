import type { FastifyRequest, FastifyReply } from "fastify";
import { extractBearerToken, decodeUserToken } from "@relaya/shared";

// Extend FastifyRequest to include userId
declare module "fastify" {
  interface FastifyRequest {
    userId?: string;
  }
}

export async function authMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const token = extractBearerToken(request.headers.authorization);

  if (!token) {
    return reply.status(401).send({ error: "missing_token" });
  }

  const userId = decodeUserToken(token);
  if (!userId) {
    return reply.status(401).send({ error: "invalid_token" });
  }

  request.userId = userId;
}
