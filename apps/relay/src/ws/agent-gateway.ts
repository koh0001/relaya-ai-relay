import type { FastifyInstance } from "fastify";
import type { SocketStream } from "@fastify/websocket";
import type { WebSocket } from "ws";
import {
  AgentHelloSchema,
  parseWsMessage,
  type JobRequestMessage,
  type DevJobRequestMessage,
  type WsMessage,
  type AgentProjectInfo,
  type PermissionConfig,
} from "@relaya/shared";
import type { AgentRegistry } from "../store/agent-registry.js";
import type { JobStore } from "../store/job-store.js";
import type { TokenStore } from "../store/token-store.js";
import type { ProjectStore } from "../store/project-store.js";
import type { MessageStore } from "../store/message-store.js";

export function setupAgentGateway(
  app: FastifyInstance,
  agentRegistry: AgentRegistry,
  jobStore: JobStore,
  tokenStore: TokenStore,
  projectStore?: ProjectStore,
  messageStore?: MessageStore
) {
  app.get("/ws/agent", { websocket: true }, (connection: SocketStream, request) => {
    const socket = connection.socket;
    let agentId: string | null = null;

    socket.on("message", (data: Buffer) => {
      const message = data.toString();

      // First message must be auth
      if (!agentId) {
        try {
          const hello = JSON.parse(message);
          const parsed = AgentHelloSchema.safeParse(hello);

          if (!parsed.success) {
            socket.send(JSON.stringify({ type: "error", code: "invalid_hello", message: "Invalid hello message" }));
            socket.close();
            return;
          }

          if (!tokenStore.has(parsed.data.token)) {
            socket.send(JSON.stringify({ type: "error", code: "auth_failed", message: "Invalid token" }));
            socket.close();
            return;
          }

          agentId = parsed.data.agentId;
          agentRegistry.register(agentId, socket, parsed.data.capabilities ?? []);

          // Record token usage
          tokenStore.recordUsage(parsed.data.token, agentId);

          // 프로젝트 정보가 있으면 자동 등록/업데이트
          if (parsed.data.projectInfo && projectStore) {
            handleProjectInfo(parsed.data.projectInfo, agentId, projectStore, app);
          }

          socket.send(JSON.stringify({ type: "auth_ok", agentId }));
          app.log.info({ agentId }, "Agent connected");

          // Check for pending jobs
          dispatchPendingJob(socket, agentId, agentRegistry, jobStore);
        } catch {
          socket.send(JSON.stringify({ type: "error", code: "parse_error", message: "Invalid JSON" }));
          socket.close();
        }
        return;
      }

      // Handle messages from authenticated agent
      const parseResult = parseWsMessage(message);
      if (!parseResult.success) {
        socket.send(JSON.stringify({ type: "error", code: "invalid_message", message: "Invalid message format" }));
        return;
      }

      handleAgentMessage(parseResult.data, agentId, agentRegistry, jobStore, app, messageStore);
    });

    socket.on("close", () => {
      if (agentId) {
        agentRegistry.unregister(agentId);
        app.log.info({ agentId }, "Agent disconnected");
      }
    });

    socket.on("error", (err) => {
      app.log.error({ err, agentId }, "WebSocket error");
    });
  });
}

function handleAgentMessage(
  msg: WsMessage,
  agentId: string,
  agentRegistry: AgentRegistry,
  jobStore: JobStore,
  app: FastifyInstance,
  messageStore?: MessageStore
) {
  switch (msg.type) {
    case "job_status": {
      const job = jobStore.get(msg.jobId);
      if (!job) {
        app.log.warn({ jobId: msg.jobId, agentId }, "Received status update for non-existent job");
        break;
      }
      jobStore.updateStatus(msg.jobId, msg.status);
      app.log.info({ jobId: msg.jobId, status: msg.status }, "Job status updated");
      break;
    }

    case "job_result": {
      const job = jobStore.get(msg.jobId);
      if (!job) {
        app.log.warn({ jobId: msg.jobId, agentId }, "Received result for non-existent job");
        break;
      }
      jobStore.complete(msg.jobId, msg.exitCode, msg.error);
      agentRegistry.setAvailable(agentId);
      app.log.info({ jobId: msg.jobId, exitCode: msg.exitCode }, "Job completed");

      // Dispatch next pending job
      const socket = agentRegistry.getSocket(agentId);
      if (socket) {
        dispatchPendingJob(socket, agentId, agentRegistry, jobStore);
      }
      break;
    }

    case "log":
      // TODO: Store logs and broadcast to clients
      app.log.debug({ jobId: msg.jobId, stream: msg.stream }, msg.data);
      break;

    case "heartbeat":
      app.log.debug({ agentId }, "Heartbeat received");
      break;

    case "dev_job_progress":
      // Dev job 진행 상황 - 클라이언트로 브로드캐스트 예정
      app.log.info({ jobId: msg.jobId, progressType: msg.progressType }, "Dev job progress");
      break;

    case "dev_job_result":
      // Dev job 완료 - 메시지 업데이트
      agentRegistry.setAvailable(agentId);
      app.log.info({ jobId: msg.jobId, success: msg.success }, "Dev job completed");

      if (messageStore) {
        const status = msg.success ? "success" : "error";
        let content = msg.summary || (msg.success ? "작업이 완료되었습니다." : "작업 중 오류가 발생했습니다.");

        // 파일 변경 내역 추가
        if (msg.filesChanged && msg.filesChanged.length > 0) {
          content += `\n\n📁 변경된 파일:\n${msg.filesChanged.map(f => `- ${f}`).join("\n")}`;
        }

        const updated = messageStore.updateMessageByJobId(msg.jobId, { content, status });
        if (updated) {
          app.log.info({ jobId: msg.jobId, messageId: updated.id }, "Message updated with dev job result");
        }
      }
      break;
  }
}

function dispatchPendingJob(
  socket: WebSocket,
  agentId: string,
  agentRegistry: AgentRegistry,
  jobStore: JobStore
) {
  if (!agentRegistry.isAvailable(agentId)) return;

  const pendingJob = jobStore.getPendingForAgent(agentId);
  if (!pendingJob) return;

  const workspaceRoot = process.env.WORKSPACE_ROOT || "/workspace";

  const request: JobRequestMessage = {
    type: "job_request",
    jobId: pendingJob.id,
    commandId: pendingJob.commandId,
    args: pendingJob.args,
    workspaceRoot: `${workspaceRoot}/${pendingJob.projectId}`,
    permissions: pendingJob.permissions, // 프로젝트 권한 정보 전달
  };

  socket.send(JSON.stringify(request));
  jobStore.updateStatus(pendingJob.id, "running");
  agentRegistry.setBusy(agentId, pendingJob.id);
}

// Export for use in routes
export function dispatchJobToAgent(
  agentId: string,
  agentRegistry: AgentRegistry,
  jobStore: JobStore
): boolean {
  const socket = agentRegistry.getSocket(agentId);
  if (!socket) return false;

  dispatchPendingJob(socket, agentId, agentRegistry, jobStore);
  return true;
}

// Dev job을 에이전트에 디스패치
export function dispatchDevJobToAgent(
  agentId: string,
  agentRegistry: AgentRegistry,
  jobId: string,
  prompt: string,
  workspaceRoot: string,
  permissions?: PermissionConfig,
  skillName?: string
): boolean {
  const socket = agentRegistry.getSocket(agentId);
  if (!socket) return false;

  if (!agentRegistry.isAvailable(agentId)) return false;

  const request: DevJobRequestMessage = {
    type: "dev_job_request",
    jobId,
    prompt,
    workspaceRoot,
    permissions,
    skillName,
  };

  socket.send(JSON.stringify(request));
  agentRegistry.setBusy(agentId, jobId);
  return true;
}

// 에이전트의 프로젝트 정보를 처리하여 프로젝트 자동 등록/업데이트
function handleProjectInfo(
  projectInfo: AgentProjectInfo,
  agentId: string,
  projectStore: ProjectStore,
  app: FastifyInstance
) {
  try {
    // 에이전트ID + 프로젝트명으로 기존 프로젝트 조회
    const existingProject = projectStore.findByAgentAndName(agentId, projectInfo.name);

    if (existingProject) {
      // 기존 프로젝트 업데이트
      projectStore.update(existingProject.id, {
        description: projectInfo.description || existingProject.description,
      });
      app.log.info({ projectId: existingProject.id, agentId, projectName: projectInfo.name }, "Project updated from agent");
    } else {
      // 새 프로젝트 생성 (시스템/에이전트에 의한 자동 등록)
      const newProject = projectStore.create({
        name: projectInfo.name,
        description: projectInfo.description,
        agentId: agentId,
        source: {
          type: "local",
          path: projectInfo.workspacePath,
        },
        permissions: {
          allowedTools: ["Read", "Edit", "Write"],
          bashCommands: ["build", "test", "lint"],
        },
      }, `agent:${agentId}`);
      app.log.info({ projectId: newProject.id, agentId, projectName: projectInfo.name }, "Project auto-registered from agent");
      console.log(`✅ 프로젝트 자동 등록: ${projectInfo.name} (${newProject.id})`);
    }
  } catch (err) {
    app.log.error({ agentId, projectName: projectInfo.name, err }, "Failed to auto-register project");
  }
}
