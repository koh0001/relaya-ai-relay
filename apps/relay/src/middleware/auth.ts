import type { FastifyRequest, FastifyReply } from "fastify";
import { extractBearerToken, decodeUserToken, decodeAuthToken } from "@relaya/shared";

// Extend FastifyRequest to include userId and userRole
declare module "fastify" {
  interface FastifyRequest {
    userId?: string;
    userRole?: "user" | "admin" | "master";
  }
}

/**
 * 일반 사용자 인증 미들웨어 (userId만 검증)
 */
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

/**
 * 역할 기반 인증 미들웨어 (userId + role 검증)
 */
export async function roleAuthMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const token = extractBearerToken(request.headers.authorization);

  if (!token) {
    return reply.status(401).send({ error: "missing_token" });
  }

  const payload = decodeAuthToken(token);
  if (!payload) {
    return reply.status(401).send({ error: "invalid_token" });
  }

  request.userId = payload.userId;
  request.userRole = payload.role;
}

/**
 * 마스터 전용 인증 미들웨어
 */
export async function masterAuthMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const token = extractBearerToken(request.headers.authorization);

  if (!token) {
    return reply.status(401).send({ error: "missing_token" });
  }

  const payload = decodeAuthToken(token);
  if (!payload || payload.role !== "master") {
    return reply.status(403).send({ error: "master_required" });
  }

  request.userId = payload.userId;
  request.userRole = payload.role;
}

/**
 * 관리자 이상 (admin 또는 master) 인증 미들웨어
 */
export async function adminAuthMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const token = extractBearerToken(request.headers.authorization);

  if (!token) {
    return reply.status(401).send({ error: "missing_token" });
  }

  const payload = decodeAuthToken(token);
  if (!payload || (payload.role !== "admin" && payload.role !== "master")) {
    return reply.status(403).send({ error: "admin_required" });
  }

  request.userId = payload.userId;
  request.userRole = payload.role;
}
