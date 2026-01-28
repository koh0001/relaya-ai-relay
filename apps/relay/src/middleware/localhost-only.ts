import type { FastifyRequest, FastifyReply } from "fastify";

/**
 * Middleware that only allows requests from localhost/127.0.0.1
 * Returns 404 for external requests to hide the endpoint from attackers
 */
export async function localhostOnly(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const ip = request.ip;

  // Check for localhost IPs
  const isLocalhost =
    ip === "127.0.0.1" ||
    ip === "::1" ||
    ip === "::ffff:127.0.0.1" ||
    ip === "localhost";

  if (!isLocalhost) {
    // Return 404 to hide the endpoint from external requests
    return reply.status(404).send({ error: "not_found" });
  }
}
