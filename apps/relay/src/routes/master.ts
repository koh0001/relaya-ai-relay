import type { FastifyInstance } from "fastify";
import type { TeamStore } from "../store/team-store.js";
import type { AgentRegistry } from "../store/agent-registry.js";
import type { ProjectStore } from "../store/project-store.js";
import { decodeAuthToken, extractBearerToken, CreateProjectSchema, UpdateProjectSchema } from "@relaya/shared";
import type { CreateProjectInput, UpdateProjectInput } from "@relaya/shared";

export function masterRoutes(
  app: FastifyInstance,
  teamStore: TeamStore,
  agentRegistry: AgentRegistry,
  projectStore: ProjectStore
) {
  // Register all master routes in a scoped context
  app.register(async function (masterApp) {
    // Master-only middleware (scoped to this plugin)
    masterApp.addHook("preHandler", async (request, reply) => {
      const token = extractBearerToken(request.headers.authorization);
      if (!token) {
        return reply.status(401).send({ error: "missing_token" });
      }

      const payload = decodeAuthToken(token);
      if (!payload || payload.role !== "master") {
        return reply.status(403).send({ error: "master_required" });
      }

      (request as any).userId = payload.userId;
      (request as any).userRole = payload.role;
    });

    // List all agents with their team assignments
    masterApp.get("/master/agents", async () => {
      const agents = agentRegistry.listOnline();
      const allAssignments = teamStore.getAllTeamAgents();
      const teams = teamStore.list();

      return agents.map((agent) => {
        const assignments = allAssignments.filter((a) => a.agentId === agent.agentId);
        return {
          agentId: agent.agentId,
          name: agent.agentId, // Use agentId as name since AgentInfo doesn't have name
          status: agent.status,
          teams: assignments.map((a) => {
            const team = teams.find((t) => t.id === a.teamId);
            return {
              teamId: a.teamId,
              teamName: team?.name || "Unknown",
              assignedAt: a.assignedAt,
            };
          }),
        };
      });
    });

    // List all teams (for assignment UI)
    masterApp.get("/master/teams", async () => {
      return teamStore.list().map((team) => ({
        id: team.id,
        name: team.name,
        description: team.description,
        memberCount: team.members.length,
      }));
    });

    // Get agents assigned to a team
    masterApp.get<{ Params: { teamId: string } }>(
      "/master/teams/:teamId/agents",
      async (request, reply) => {
        const { teamId } = request.params;
        const team = teamStore.get(teamId);
        if (!team) {
          return reply.status(404).send({ error: "team_not_found" });
        }

        const assignments = teamStore.getTeamAgents(teamId);
        const agents = agentRegistry.listOnline();

        return assignments.map((a) => {
          const agent = agents.find((ag) => ag.agentId === a.agentId);
          return {
            agentId: a.agentId,
            name: agent?.agentId || a.agentId,
            assignedAt: a.assignedAt,
            assignedBy: a.assignedBy,
          };
        });
      }
    );

    // Assign agent to team
    masterApp.post<{ Params: { teamId: string }; Body: { agentId: string } }>(
      "/master/teams/:teamId/agents",
      async (request, reply) => {
        const { teamId } = request.params;
        const { agentId } = request.body || {};
        const userId = (request as any).userId;

        if (!agentId) {
          return reply.status(400).send({ error: "missing_agent_id" });
        }

        const team = teamStore.get(teamId);
        if (!team) {
          return reply.status(404).send({ error: "team_not_found" });
        }

        const assignment = teamStore.assignAgent(teamId, agentId, userId);
        if (!assignment) {
          return reply.status(500).send({ error: "assignment_failed" });
        }

        return reply.status(201).send(assignment);
      }
    );

    // Unassign agent from team
    masterApp.delete<{ Params: { teamId: string; agentId: string } }>(
      "/master/teams/:teamId/agents/:agentId",
      async (request, reply) => {
        const { teamId, agentId } = request.params;

        const team = teamStore.get(teamId);
        if (!team) {
          return reply.status(404).send({ error: "team_not_found" });
        }

        const success = teamStore.unassignAgent(teamId, agentId);
        if (!success) {
          return reply.status(404).send({ error: "assignment_not_found" });
        }

        return reply.status(204).send();
      }
    );

    // Update agent's team assignments (bulk update)
    masterApp.put<{ Params: { agentId: string }; Body: { teamIds: string[] } }>(
      "/master/agents/:agentId/teams",
      async (request, reply) => {
        const { agentId } = request.params;
        const { teamIds } = request.body || {};
        const userId = (request as any).userId;

        if (!Array.isArray(teamIds)) {
          return reply.status(400).send({ error: "invalid_team_ids" });
        }

        // Get current assignments
        const currentTeams = teamStore.getAgentTeams(agentId);

        // Remove from teams not in new list
        for (const teamId of currentTeams) {
          if (!teamIds.includes(teamId)) {
            teamStore.unassignAgent(teamId, agentId);
          }
        }

        // Add to new teams
        for (const teamId of teamIds) {
          if (!currentTeams.includes(teamId)) {
            teamStore.assignAgent(teamId, agentId, userId);
          }
        }

        // Return updated assignments
        const updatedTeams = teamStore.getAgentTeams(agentId);
        const teams = teamStore.list();

        return {
          agentId,
          teams: updatedTeams.map((teamId) => {
            const team = teams.find((t) => t.id === teamId);
            return {
              teamId,
              teamName: team?.name || "Unknown",
            };
          }),
        };
      }
    );

    // ========== Project Management ==========

    // List all projects
    masterApp.get("/master/projects", async () => {
      const projects = projectStore.list();
      const teams = teamStore.list();
      const agents = agentRegistry.listOnline();

      return projects.map((project) => ({
        ...project,
        teamName: project.teamId
          ? teams.find((t) => t.id === project.teamId)?.name
          : undefined,
        agentStatus: project.agentId
          ? agents.find((a) => a.agentId === project.agentId)?.status || "offline"
          : undefined,
      }));
    });

    // Create project
    masterApp.post<{ Body: CreateProjectInput }>(
      "/master/projects",
      async (request, reply) => {
        const userId = (request as any).userId;
        const parseResult = CreateProjectSchema.safeParse(request.body);

        if (!parseResult.success) {
          return reply.status(400).send({
            error: "validation_failed",
            details: parseResult.error.issues,
          });
        }

        const project = projectStore.create(parseResult.data, userId);
        return reply.status(201).send(project);
      }
    );

    // Get project by ID
    masterApp.get<{ Params: { id: string } }>(
      "/master/projects/:id",
      async (request, reply) => {
        const project = projectStore.get(request.params.id);
        if (!project) {
          return reply.status(404).send({ error: "project_not_found" });
        }

        const teams = teamStore.list();
        const agents = agentRegistry.listOnline();

        return {
          ...project,
          teamName: project.teamId
            ? teams.find((t) => t.id === project.teamId)?.name
            : undefined,
          agentStatus: project.agentId
            ? agents.find((a) => a.agentId === project.agentId)?.status || "offline"
            : undefined,
        };
      }
    );

    // Update project
    masterApp.put<{ Params: { id: string }; Body: UpdateProjectInput }>(
      "/master/projects/:id",
      async (request, reply) => {
        const { id } = request.params;
        const parseResult = UpdateProjectSchema.safeParse(request.body);

        if (!parseResult.success) {
          return reply.status(400).send({
            error: "validation_failed",
            details: parseResult.error.issues,
          });
        }

        const project = projectStore.update(id, parseResult.data);
        if (!project) {
          return reply.status(404).send({ error: "project_not_found" });
        }

        return project;
      }
    );

    // Delete project
    masterApp.delete<{ Params: { id: string } }>(
      "/master/projects/:id",
      async (request, reply) => {
        const success = projectStore.delete(request.params.id);
        if (!success) {
          return reply.status(404).send({ error: "project_not_found" });
        }
        return reply.status(204).send();
      }
    );

    // Set/update project agent
    masterApp.put<{ Params: { id: string }; Body: { agentId: string | null } }>(
      "/master/projects/:id/agent",
      async (request, reply) => {
        const { id } = request.params;
        const { agentId } = request.body || {};

        const project = projectStore.setAgent(id, agentId);
        if (!project) {
          return reply.status(404).send({ error: "project_not_found" });
        }

        return project;
      }
    );

    // Remove project agent
    masterApp.delete<{ Params: { id: string } }>(
      "/master/projects/:id/agent",
      async (request, reply) => {
        const project = projectStore.setAgent(request.params.id, null);
        if (!project) {
          return reply.status(404).send({ error: "project_not_found" });
        }
        return project;
      }
    );

    // ========== Agent Control ==========

    // Ping agent
    masterApp.post<{ Params: { agentId: string } }>(
      "/master/agents/:agentId/ping",
      async (request, reply) => {
        const { agentId } = request.params;
        const socket = agentRegistry.getSocket(agentId);

        if (!socket) {
          return reply.status(404).send({ error: "agent_not_found" });
        }

        const startTime = Date.now();
        socket.send(JSON.stringify({ type: "ping" }));

        // Note: In a real implementation, we'd wait for pong response
        // For now, just return success if agent is connected
        return { success: true, latency: Date.now() - startTime };
      }
    );

    // Kick agent (force disconnect)
    masterApp.post<{ Params: { agentId: string }; Body: { reason?: string } }>(
      "/master/agents/:agentId/kick",
      async (request, reply) => {
        const { agentId } = request.params;
        const { reason } = request.body || {};
        const socket = agentRegistry.getSocket(agentId);

        if (!socket) {
          return reply.status(404).send({ error: "agent_not_found" });
        }

        socket.send(JSON.stringify({ type: "kick", reason: reason || "Disconnected by administrator" }));
        socket.close();
        agentRegistry.unregister(agentId);

        return { success: true, message: `Agent ${agentId} disconnected` };
      }
    );

    // ========== Agent Registry Management ==========

    // List all known agents (including offline)
    masterApp.get("/master/agents/known", async () => {
      const known = agentRegistry.listKnown();
      const online = agentRegistry.listOnline();
      const onlineIds = new Set(online.map((a) => a.agentId));

      return known.map((agent) => ({
        ...agent,
        status: onlineIds.has(agent.agentId) ? "online" : "offline",
      }));
    });

    // Cleanup stale agent references
    masterApp.post("/master/agents/cleanup", async () => {
      const result = teamStore.cleanupStaleAgents();
      return {
        success: true,
        removed: result.removed,
        details: result.details,
      };
    });

    // Remove agent from registry completely
    masterApp.delete<{ Params: { agentId: string } }>(
      "/master/agents/:agentId",
      async (request, reply) => {
        const { agentId } = request.params;

        // Remove from AgentRegistry
        const removed = agentRegistry.removeAgent(agentId);

        // Unassign from all teams
        const teams = teamStore.list();
        for (const team of teams) {
          teamStore.unassignAgent(team.id, agentId);
        }

        return {
          success: removed,
          message: removed
            ? `Agent ${agentId} removed`
            : `Agent ${agentId} not found`,
        };
      }
    );
  });
}
