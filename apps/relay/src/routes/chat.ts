import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import { extractBearerToken, decodeAuthToken } from "@relaya/shared";
import type { MessageStore } from "../store/message-store.js";
import type { AgentRegistry } from "../store/agent-registry.js";
import type { ConfigStore } from "../store/config-store.js";
import { generateChatResponse } from "../services/claude.js";
import { handleCommand, executeCommand, type BotStyle, type CommandId, type Choice } from "../services/command-handler.js";

// Extend FastifyRequest for authenticated routes
interface AuthenticatedRequest extends FastifyRequest {
  userId: string;
  userNickname: string;
}

// Map botId to BotStyle
const BOT_STYLE_MAP: Record<string, BotStyle> = {
  mochi: "cute",
  luna: "formal",
  custom: "friendly",
};

const ChatRequestSchema = z.object({
  sessionId: z.string().min(1),
  message: z.string().min(1),
  botId: z.string().optional().default("mochi"),
  style: z.enum(["cute", "friendly", "tsundere", "butler", "formal"]).optional(),
  customName: z.string().optional(),
});

const CommandRequestSchema = z.object({
  sessionId: z.string().min(1),
  commandId: z.enum([
    // 빌드/테스트
    "build", "test", "lint", "format", "typecheck",
    // Git (읽기 전용)
    "status", "diff",
    // 프로젝트 정보
    "files", "tree", "info",
    // 시스템
    "agents", "health", "help", "menu"
  ]),
  botId: z.string().optional().default("mochi"),
});

export function chatRoutes(
  app: FastifyInstance,
  messageStore: MessageStore,
  agentRegistry?: AgentRegistry,
  configStore?: ConfigStore
) {
  // Scoped routes with auth
  app.register(async function (scopedApp) {
    // Auth middleware
    scopedApp.addHook("preHandler", async (request, reply) => {
      const token = extractBearerToken(request.headers.authorization);
      if (!token) {
        return reply.status(401).send({ error: "missing_token" });
      }

      const payload = decodeAuthToken(token);
      if (!payload) {
        return reply.status(401).send({ error: "invalid_token" });
      }

      (request as AuthenticatedRequest).userId = payload.userId;
      (request as AuthenticatedRequest).userNickname = payload.nickname;
    });

    // Check if AI is configured
    scopedApp.get("/chat/status", async () => {
      const aiEnabled = configStore?.hasApiKey() ?? false;
      return {
        aiEnabled,
        source: configStore?.getAiSource() ?? "none",
        commandMode: !aiEnabled,
      };
    });

    // Send chat message and get AI response (or command response)
    scopedApp.post("/chat", async (request, reply) => {
      const parseResult = ChatRequestSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: "invalid_request",
          details: parseResult.error.errors,
        });
      }

      const { sessionId, message, botId, style, customName } = parseResult.data;
      const userId = (request as AuthenticatedRequest).userId;

      // Get session
      const session = messageStore.getSession(sessionId);
      if (!session) {
        return reply.status(404).send({ error: "session_not_found" });
      }

      // Verify session belongs to user
      if (session.userId !== userId) {
        return reply.status(403).send({ error: "session_not_owned" });
      }

      // Save user message
      const userMessage = messageStore.addMessage(sessionId, {
        userId,
        sessionId,
        content: message,
        sender: "user",
        timestamp: new Date().toISOString(),
      });

      let botContent: string;
      let choices: Choice[] | undefined;

      // Check if AI is enabled (via ConfigStore)
      const aiEnabled = configStore?.hasApiKey() ?? false;

      if (aiEnabled) {
        // Use Claude AI - 최근 20개 메시지만 조회
        const history = messageStore.getRecentSessionMessages(sessionId, 20);
        const chatHistory = history.map((m) => ({
          role: (m.sender === "user" ? "user" : "assistant") as "user" | "assistant",
          content: m.content,
        }));

        const apiKey = configStore!.getApiKey()!;
        const agents = agentRegistry?.listOnline() || [];
        botContent = await generateChatResponse(chatHistory, botId, apiKey, style, customName, agents);
      } else {
        // Use command handler (no AI available)
        const botStyle = BOT_STYLE_MAP[botId] || "friendly";
        const agents = agentRegistry?.listOnline() || [];

        const result = await handleCommand(message, botStyle, { agents });
        botContent = result.content;
        choices = result.choices;
      }

      // Save bot message
      const botMessage = messageStore.addMessage(sessionId, {
        userId,
        sessionId,
        content: botContent,
        sender: "bot",
        timestamp: new Date().toISOString(),
      });

      return {
        userMessage,
        botMessage: {
          ...botMessage,
          choices,
        },
      };
    });

    // Execute command directly (for choice buttons)
    scopedApp.post("/chat/command", async (request, reply) => {
      const parseResult = CommandRequestSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: "invalid_request",
          details: parseResult.error.errors,
        });
      }

      const { sessionId, commandId, botId } = parseResult.data;
      const userId = (request as AuthenticatedRequest).userId;

      // Get session
      const session = messageStore.getSession(sessionId);
      if (!session) {
        return reply.status(404).send({ error: "session_not_found" });
      }

      // Verify session belongs to user
      if (session.userId !== userId) {
        return reply.status(403).send({ error: "session_not_owned" });
      }

      // Save user selection as message
      const commandLabels: Record<CommandId, string> = {
        // 빌드/테스트
        build: "빌드 실행",
        test: "테스트 실행",
        lint: "린트 검사",
        format: "코드 포맷팅",
        typecheck: "타입 체크",
        // Git
        status: "Git 상태",
        diff: "변경 내용",
        // 프로젝트 정보
        files: "파일 목록",
        tree: "디렉토리 구조",
        info: "프로젝트 정보",
        // 시스템
        agents: "에이전트 목록",
        health: "서버 상태",
        help: "도움말",
        menu: "메뉴",
      };

      const userMessage = messageStore.addMessage(sessionId, {
        userId,
        sessionId,
        content: commandLabels[commandId] || commandId,
        sender: "user",
        timestamp: new Date().toISOString(),
      });

      // Execute command
      const botStyle = BOT_STYLE_MAP[botId] || "friendly";
      const agents = agentRegistry?.listOnline() || [];

      const result = await executeCommand(commandId, botStyle, { agents });

      // Save bot message
      const botMessage = messageStore.addMessage(sessionId, {
        userId,
        sessionId,
        content: result.content,
        sender: "bot",
        timestamp: new Date().toISOString(),
      });

      return {
        userMessage,
        botMessage: {
          ...botMessage,
          choices: result.choices,
        },
      };
    });
  });
}
