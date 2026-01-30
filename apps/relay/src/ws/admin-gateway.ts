import type { FastifyInstance } from "fastify";
import type { SocketStream } from "@fastify/websocket";
import type { WebSocket } from "ws";
import type { AgentRegistry, AgentEvent } from "../store/agent-registry.js";
import type { AuthStore } from "../store/auth-store.js";
import { decodeAuthToken } from "@relaya/shared";

interface AdminClient {
  socket: WebSocket;
  userId: string;
}

export function setupAdminGateway(
  app: FastifyInstance,
  agentRegistry: AgentRegistry,
  authStore: AuthStore
): () => void {
  const adminClients: Set<AdminClient> = new Set();

  // Broadcast agent events to all connected admin clients
  const agentEventHandler = (event: AgentEvent) => {
    const message = JSON.stringify({
      type: "agent_event",
      eventType: event.type,
      agentId: event.agentId,
      status: event.status,
      timestamp: event.timestamp,
    });

    for (const client of adminClients) {
      if (client.socket.readyState === 1) { // WebSocket.OPEN
        client.socket.send(message);
      }
    }
  };

  agentRegistry.on("agentEvent", agentEventHandler);

  app.get("/ws/admin", { websocket: true }, (connection: SocketStream, request) => {
    const socket = connection.socket;
    let adminClient: AdminClient | null = null;

    // Get token from query string
    const url = new URL(request.url || "", `http://${request.headers.host}`);
    const token = url.searchParams.get("token");

    if (!token) {
      socket.send(JSON.stringify({ type: "error", code: "auth_required", message: "Token required" }));
      socket.close();
      return;
    }

    // Verify token using shared decodeAuthToken
    const decoded = decodeAuthToken(token);

    if (!decoded) {
      socket.send(JSON.stringify({ type: "error", code: "invalid_token", message: "Invalid or expired token" }));
      socket.close();
      return;
    }

    // Only allow admin or master roles
    if (decoded.role !== "admin" && decoded.role !== "master") {
      socket.send(JSON.stringify({ type: "error", code: "forbidden", message: "Admin access required" }));
      socket.close();
      return;
    }

    adminClient = { socket, userId: decoded.userId };
    adminClients.add(adminClient);

    socket.send(JSON.stringify({ type: "auth_ok", userId: decoded.userId }));
    app.log.info({ userId: decoded.userId }, "Admin client connected to WebSocket");

    // Send current agent list
    const agents = agentRegistry.listOnline();
    socket.send(JSON.stringify({
      type: "agent_list",
      agents: agents.map(a => ({
        agentId: a.agentId,
        status: a.status,
        connectedAt: a.connectedAt,
      })),
    }));

    socket.on("message", (data: Buffer) => {
      const message = data.toString();
      try {
        const parsed = JSON.parse(message);

        // Handle ping/pong for connection keep-alive
        if (parsed.type === "ping") {
          socket.send(JSON.stringify({ type: "pong", timestamp: new Date().toISOString() }));
        }
      } catch {
        // Ignore invalid messages
      }
    });

    socket.on("close", () => {
      if (adminClient) {
        adminClients.delete(adminClient);
        app.log.info({ userId: adminClient.userId }, "Admin client disconnected from WebSocket");
      }
    });

    socket.on("error", (err) => {
      app.log.error({ err, userId: adminClient?.userId }, "Admin WebSocket error");
    });
  });

  // Return cleanup function to remove event listener
  return () => {
    agentRegistry.off("agentEvent", agentEventHandler);
    // Close all admin client connections
    for (const client of adminClients) {
      client.socket.close();
    }
    adminClients.clear();
  };
}
