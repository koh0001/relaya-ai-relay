import type { FastifyInstance } from "fastify";
import type { MessageStore } from "../store/message-store.js";
import { authMiddleware } from "../middleware/auth.js";
import { SyncRequestSchema } from "@relaya/shared";

export function messageRoutes(app: FastifyInstance, messageStore: MessageStore) {
  // All routes in this plugin require auth
  app.addHook("preHandler", authMiddleware);

  // List user sessions
  app.get("/sessions", async (request) => {
    return messageStore.getUserSessions(request.userId!);
  });

  // Create session
  app.post<{ Body: { botId: string } }>("/sessions", async (request, reply) => {
    const { botId } = request.body;
    if (!botId) {
      return reply.status(400).send({ error: "botId_required" });
    }
    const session = messageStore.createSession(request.userId!, botId);
    return reply.status(201).send(session);
  });

  // Get session by ID
  app.get<{ Params: { sessionId: string } }>("/sessions/:sessionId", async (request, reply) => {
    const session = messageStore.getSession(request.params.sessionId);
    if (!session) {
      return reply.status(404).send({ error: "session_not_found" });
    }
    return session;
  });

  // Get session messages
  app.get<{ Params: { sessionId: string } }>("/sessions/:sessionId/messages", async (request, reply) => {
    const session = messageStore.getSession(request.params.sessionId);
    if (!session) {
      return reply.status(404).send({ error: "session_not_found" });
    }
    return messageStore.getSessionMessages(request.params.sessionId);
  });

  // Sync messages
  app.post<{ Params: { sessionId: string } }>("/sessions/:sessionId/sync", async (request, reply) => {
    const session = messageStore.getSession(request.params.sessionId);
    if (!session) {
      return reply.status(404).send({ error: "session_not_found" });
    }

    const parseResult = SyncRequestSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({ error: "invalid_request", details: parseResult.error.issues });
    }

    const messages = messageStore.syncMessages(
      request.params.sessionId,
      parseResult.data.messages
    );

    return {
      messages,
      syncedAt: new Date().toISOString(),
    };
  });
}
