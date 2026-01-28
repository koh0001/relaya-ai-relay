import type { FastifyInstance } from "fastify";
import type { TeamStore } from "../store/team-store.js";
import type { AuthStore } from "../store/auth-store.js";
import type { ProjectStore } from "../store/project-store.js";
import type { AgentRegistry } from "../store/agent-registry.js";
import { authMiddleware } from "../middleware/auth.js";
import type { TeamRole } from "@relaya/shared";

interface CreateTeamBody {
  name: string;
  description?: string;
}

interface UpdateTeamBody {
  name?: string;
  description?: string;
}

interface AddMemberBody {
  userId: string;
  role?: TeamRole;
}

interface UpdateMemberBody {
  role: TeamRole;
}

export function teamRoutes(
  app: FastifyInstance,
  teamStore: TeamStore,
  authStore: AuthStore,
  projectStore: ProjectStore,
  agentRegistry: AgentRegistry
) {
  // Register as a scoped plugin to avoid global hook pollution
  app.register(async function (scopedApp) {
    // All routes in this plugin require auth
    scopedApp.addHook("preHandler", authMiddleware);

    // List user's teams
    scopedApp.get("/teams", async (request) => {
    const teams = teamStore.listByUser(request.userId!);
    return teams.map((team) => ({
      ...team,
      memberCount: team.members.length,
      userRole: teamStore.getMemberRole(team.id, request.userId!),
      projectCount: projectStore.list().filter((p) => p.teamId === team.id).length,
    }));
  });

  // Get team by ID
  scopedApp.get<{ Params: { id: string } }>("/teams/:id", async (request, reply) => {
    const team = teamStore.get(request.params.id);
    if (!team) {
      return reply.status(404).send({ error: "team_not_found" });
    }

    // Check if user is a member
    if (!teamStore.isMember(team.id, request.userId!)) {
      return reply.status(403).send({ error: "not_a_member" });
    }

    // Get member details with user info
    const membersWithInfo = team.members.map((member) => {
      const user = authStore.getUser(member.userId);
      return {
        ...member,
        nickname: user?.nickname || "Unknown",
      };
    });

    return {
      ...team,
      members: membersWithInfo,
      memberCount: team.members.length,
      userRole: teamStore.getMemberRole(team.id, request.userId!),
      projectCount: projectStore.list().filter((p) => p.teamId === team.id).length,
    };
  });

  // Create team
  scopedApp.post<{ Body: CreateTeamBody }>("/teams", async (request, reply) => {
    const { name, description } = request.body;

    if (!name || name.trim().length === 0) {
      return reply.status(400).send({ error: "name_required" });
    }

    const team = teamStore.create(name.trim(), request.userId!, description?.trim());
    return reply.status(201).send({
      ...team,
      memberCount: 1,
      userRole: "owner",
    });
  });

  // Update team
  scopedApp.put<{ Params: { id: string }; Body: UpdateTeamBody }>(
    "/teams/:id",
    async (request, reply) => {
      const team = teamStore.get(request.params.id);
      if (!team) {
        return reply.status(404).send({ error: "team_not_found" });
      }

      // Only admin or owner can update
      if (!teamStore.isAdminOrOwner(team.id, request.userId!)) {
        return reply.status(403).send({ error: "permission_denied" });
      }

      const updated = teamStore.update(request.params.id, request.body);
      return updated;
    }
  );

  // Delete team
  scopedApp.delete<{ Params: { id: string } }>("/teams/:id", async (request, reply) => {
    const team = teamStore.get(request.params.id);
    if (!team) {
      return reply.status(404).send({ error: "team_not_found" });
    }

    // Only owner can delete
    if (team.ownerId !== request.userId) {
      return reply.status(403).send({ error: "only_owner_can_delete" });
    }

    teamStore.delete(request.params.id);
    return reply.status(204).send();
  });

  // Add member to team
  scopedApp.post<{ Params: { id: string }; Body: AddMemberBody }>(
    "/teams/:id/members",
    async (request, reply) => {
      const team = teamStore.get(request.params.id);
      if (!team) {
        return reply.status(404).send({ error: "team_not_found" });
      }

      // Only admin or owner can add members
      if (!teamStore.isAdminOrOwner(team.id, request.userId!)) {
        return reply.status(403).send({ error: "permission_denied" });
      }

      const { userId, role = "member" } = request.body;

      // Verify user exists
      const user = authStore.getUser(userId);
      if (!user) {
        return reply.status(400).send({ error: "user_not_found" });
      }

      const updated = teamStore.addMember(request.params.id, userId, role);
      return updated;
    }
  );

  // Remove member from team
  scopedApp.delete<{ Params: { id: string; userId: string } }>(
    "/teams/:id/members/:userId",
    async (request, reply) => {
      const team = teamStore.get(request.params.id);
      if (!team) {
        return reply.status(404).send({ error: "team_not_found" });
      }

      // Only admin or owner can remove members
      if (!teamStore.isAdminOrOwner(team.id, request.userId!)) {
        return reply.status(403).send({ error: "permission_denied" });
      }

      // Cannot remove owner
      if (team.ownerId === request.params.userId) {
        return reply.status(400).send({ error: "cannot_remove_owner" });
      }

      const updated = teamStore.removeMember(request.params.id, request.params.userId);
      if (!updated) {
        return reply.status(400).send({ error: "member_not_found" });
      }
      return updated;
    }
  );

  // Update member role
  scopedApp.patch<{ Params: { id: string; userId: string }; Body: UpdateMemberBody }>(
    "/teams/:id/members/:userId",
    async (request, reply) => {
      const team = teamStore.get(request.params.id);
      if (!team) {
        return reply.status(404).send({ error: "team_not_found" });
      }

      // Only owner can change roles
      if (team.ownerId !== request.userId) {
        return reply.status(403).send({ error: "only_owner_can_change_roles" });
      }

      const { role } = request.body;
      const updated = teamStore.updateMemberRole(request.params.id, request.params.userId, role);
      if (!updated) {
        return reply.status(400).send({ error: "cannot_update_role" });
      }
      return updated;
    }
  );

  // Get team's projects
  scopedApp.get<{ Params: { id: string } }>("/teams/:id/projects", async (request, reply) => {
    const team = teamStore.get(request.params.id);
    if (!team) {
      return reply.status(404).send({ error: "team_not_found" });
    }

    // Check if user is a member
    if (!teamStore.isMember(team.id, request.userId!)) {
      return reply.status(403).send({ error: "not_a_member" });
    }

    const projects = projectStore.list().filter((p) => p.teamId === team.id);
    return projects;
  });

  // GET /user/agents - Get agents assigned to user's teams
  scopedApp.get("/user/agents", async (request) => {
    const userId = request.userId!;
    const userTeams = teamStore.listByUser(userId);

    // Collect unique agents from all user's teams
    const agentMap = new Map<string, { agentId: string; teams: Array<{ teamId: string; teamName: string }> }>();

    for (const team of userTeams) {
      const teamAgents = teamStore.getTeamAgents(team.id);
      for (const assignment of teamAgents) {
        const existing = agentMap.get(assignment.agentId);
        if (existing) {
          existing.teams.push({ teamId: team.id, teamName: team.name });
        } else {
          agentMap.set(assignment.agentId, {
            agentId: assignment.agentId,
            teams: [{ teamId: team.id, teamName: team.name }]
          });
        }
      }
    }

    // Get online status from agent registry
    const onlineAgents = agentRegistry.listOnline();

    return Array.from(agentMap.values()).map(agent => {
      const liveAgent = onlineAgents.find(a => a.agentId === agent.agentId);
      return {
        agentId: agent.agentId,
        name: agent.agentId,
        status: liveAgent?.status || 'offline',
        teams: agent.teams
      };
    });
  });
  });
}
