import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import { extractBearerToken, decodeAuthToken } from "@relaya/shared";
import type { MessageStore } from "../store/message-store.js";
import type { AgentRegistry } from "../store/agent-registry.js";
import type { ConfigStore } from "../store/config-store.js";
import { generateChatResponse } from "../services/claude.js";
import { handleCommand, executeCommand, type BotStyle, type CommandId, type Choice } from "../services/command-handler.js";
import { classifyMessage } from "../services/message-classifier.js";
import { dispatchDevJobToAgent } from "../ws/agent-gateway.js";
import { randomUUID } from "node:crypto";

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
  agentId: z.string().nullable().optional(),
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
    "agents", "health", "help", "menu", "skills"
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

      const { sessionId, message, botId, style, customName, agentId: requestedAgentId } = parseResult.data;
      const userId = (request as AuthenticatedRequest).userId;
      const botStyle = BOT_STYLE_MAP[botId] || "friendly";

      // Get session
      const session = messageStore.getSession(sessionId);
      if (!session) {
        return reply.status(404).send({ error: "session_not_found" });
      }

      // Verify session belongs to user
      if (session.userId !== userId) {
        return reply.status(403).send({ error: "session_not_owned" });
      }

      // 메시지 분류
      const classified = classifyMessage(message);
      app.log.info({ type: classified.type, message: message.slice(0, 50) }, "Message classified");

      // dev_request: 에이전트의 Claude Code로 전달
      if (classified.type === "dev_request") {
        const prompt = classified.prompt || message;
        const skillName = classified.skillName;

        // Save user message
        const userMessage = messageStore.addMessage(sessionId, {
          userId,
          sessionId,
          content: message,
          sender: "user",
          timestamp: new Date().toISOString(),
        });

        // Find available agent (use requested agent if specified)
        const agents = agentRegistry?.listOnline() || [];
        const targetAgent = requestedAgentId
          ? agents.find(a => a.agentId === requestedAgentId)
          : agents.find(a => a.status === "online");

        if (!targetAgent || !agentRegistry) {
          const noAgentMsg = requestedAgentId
            ? (botStyle === "cute"
              ? `😿 앗, 선택한 에이전트(${requestedAgentId})가 오프라인이야! 다른 에이전트를 선택하거나 해당 에이전트를 실행해줘~`
              : `선택한 에이전트(${requestedAgentId})가 오프라인입니다. 다른 에이전트를 선택하거나 해당 에이전트를 실행해주세요.`)
            : (botStyle === "cute"
              ? "😿 앗, 지금 연결된 에이전트가 없어요! 에이전트를 먼저 실행해주세요~"
              : "연결된 에이전트가 없습니다. 에이전트를 실행해주세요.");

          const botMessage = messageStore.addMessage(sessionId, {
            userId,
            sessionId,
            content: noAgentMsg,
            sender: "bot",
            timestamp: new Date().toISOString(),
          });

          return { userMessage, botMessage };
        }

        // Generate job ID and dispatch to agent
        const jobId = randomUUID();
        const workspaceRoot = process.env.WORKSPACE_ROOT || "/workspace";

        const dispatched = dispatchDevJobToAgent(
          targetAgent.agentId,
          agentRegistry,
          jobId,
          prompt,
          workspaceRoot,
          undefined,
          skillName
        );

        if (!dispatched) {
          const busyMsg = botStyle === "cute"
            ? "😅 에이전트가 지금 다른 작업 중이에요! 잠시 후 다시 시도해주세요~"
            : "에이전트가 현재 작업 중입니다. 잠시 후 다시 시도해주세요.";

          const botMessage = messageStore.addMessage(sessionId, {
            userId,
            sessionId,
            content: busyMsg,
            sender: "bot",
            timestamp: new Date().toISOString(),
          });

          return { userMessage, botMessage };
        }

        // Return processing message
        const processingMsg = botStyle === "cute"
          ? `🤖 알겠어요! Claude Code가 작업을 시작했어요~\n\n📋 작업 ID: \`${jobId}\`\n🖥️ 에이전트: ${targetAgent.agentId}${skillName ? `\n📚 스킬: ${skillName}` : ''}`
          : `Claude Code 작업이 시작되었습니다.\n\n작업 ID: \`${jobId}\`\n에이전트: ${targetAgent.agentId}${skillName ? `\n스킬: ${skillName}` : ''}`;

        const botMessage = messageStore.addMessage(sessionId, {
          userId,
          sessionId,
          content: processingMsg,
          sender: "bot",
          timestamp: new Date().toISOString(),
          jobId,
          status: "running",
        });

        return {
          userMessage,
          botMessage,
          jobId,
          agentId: targetAgent.agentId,
        };
      }

      // simple_command: 명령어 직접 실행
      if (classified.type === "simple_command" && classified.commandId) {
        // Save user message
        const userMessage = messageStore.addMessage(sessionId, {
          userId,
          sessionId,
          content: message,
          sender: "user",
          timestamp: new Date().toISOString(),
        });

        const agents = agentRegistry?.listOnline() || [];
        const result = await executeCommand(classified.commandId as CommandId, botStyle, { agents });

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
      }

      // chat: 일반 대화 (Claude AI 또는 명령어 핸들러)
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
        skills: "스킬 목록",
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

    // Dev request endpoint - dispatch to agent's Claude Code
    const DevRequestSchema = z.object({
      sessionId: z.string().min(1),
      prompt: z.string().min(1),
      agentId: z.string().optional(), // 특정 에이전트 지정 (없으면 자동 선택)
      skillName: z.string().optional(), // 특정 스킬 지정
      botId: z.string().optional().default("mochi"),
    });

    scopedApp.post("/chat/dev", async (request, reply) => {
      const parseResult = DevRequestSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          error: "invalid_request",
          details: parseResult.error.errors,
        });
      }

      const { sessionId, prompt, agentId, skillName, botId } = parseResult.data;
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

      // Find available agent
      const agents = agentRegistry?.listOnline() || [];
      let targetAgent = agentId
        ? agents.find(a => a.agentId === agentId)
        : agents.find(a => a.status === "online");

      if (!targetAgent || !agentRegistry) {
        const botStyle = BOT_STYLE_MAP[botId] || "friendly";
        const noAgentMsg = botStyle === "cute"
          ? "😿 앗, 지금 연결된 에이전트가 없어요! 에이전트를 먼저 실행해주세요~"
          : "연결된 에이전트가 없습니다. 에이전트를 실행해주세요.";

        // Save messages
        const userMessage = messageStore.addMessage(sessionId, {
          userId,
          sessionId,
          content: prompt,
          sender: "user",
          timestamp: new Date().toISOString(),
        });

        const botMessage = messageStore.addMessage(sessionId, {
          userId,
          sessionId,
          content: noAgentMsg,
          sender: "bot",
          timestamp: new Date().toISOString(),
        });

        return { userMessage, botMessage };
      }

      // Save user message
      const userMessage = messageStore.addMessage(sessionId, {
        userId,
        sessionId,
        content: prompt,
        sender: "user",
        timestamp: new Date().toISOString(),
      });

      // Generate job ID and dispatch to agent
      const jobId = randomUUID();
      const workspaceRoot = process.env.WORKSPACE_ROOT || "/workspace";

      const dispatched = dispatchDevJobToAgent(
        targetAgent.agentId,
        agentRegistry,
        jobId,
        prompt,
        workspaceRoot,
        undefined, // permissions - use agent default
        skillName
      );

      if (!dispatched) {
        const botStyle = BOT_STYLE_MAP[botId] || "friendly";
        const busyMsg = botStyle === "cute"
          ? "😅 에이전트가 지금 다른 작업 중이에요! 잠시 후 다시 시도해주세요~"
          : "에이전트가 현재 작업 중입니다. 잠시 후 다시 시도해주세요.";

        const botMessage = messageStore.addMessage(sessionId, {
          userId,
          sessionId,
          content: busyMsg,
          sender: "bot",
          timestamp: new Date().toISOString(),
        });

        return { userMessage, botMessage };
      }

      // Return processing message
      const botStyle = BOT_STYLE_MAP[botId] || "friendly";
      const processingMsg = botStyle === "cute"
        ? `🤖 알겠어요! Claude Code가 작업을 시작했어요~\n\n📋 작업 ID: \`${jobId}\`\n🖥️ 에이전트: ${targetAgent.agentId}${skillName ? `\n📚 스킬: ${skillName}` : ''}`
        : `Claude Code 작업이 시작되었습니다.\n\n작업 ID: \`${jobId}\`\n에이전트: ${targetAgent.agentId}${skillName ? `\n스킬: ${skillName}` : ''}`;

      const botMessage = messageStore.addMessage(sessionId, {
        userId,
        sessionId,
        content: processingMsg,
        sender: "bot",
        timestamp: new Date().toISOString(),
        jobId,
        status: "running",
      });

      return {
        userMessage,
        botMessage,
        jobId,
        agentId: targetAgent.agentId,
      };
    });
  });
}
