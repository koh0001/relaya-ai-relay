import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { nanoid } from "nanoid";
import type { Team, TeamMember, TeamRole, TeamAgent } from "@relaya/shared";
import type { AgentRegistry } from "./agent-registry.js";

export class TeamStore {
  private teams: Map<string, Team> = new Map();
  private teamAgents: Map<string, TeamAgent[]> = new Map(); // teamId -> agents
  private filePath: string;
  private agentRegistry?: AgentRegistry;

  constructor(dataDir: string = "./data", agentRegistry?: AgentRegistry) {
    this.filePath = join(dataDir, "teams.json");
    this.agentRegistry = agentRegistry;
    this.load();
  }

  private load(): void {
    try {
      if (existsSync(this.filePath)) {
        const data = JSON.parse(readFileSync(this.filePath, "utf-8"));
        for (const team of data.teams || []) {
          this.teams.set(team.id, team);
        }
        // Load team-agent assignments
        for (const [teamId, agents] of Object.entries(data.teamAgents || {})) {
          this.teamAgents.set(teamId, agents as TeamAgent[]);
        }
        console.log(`Loaded ${this.teams.size} teams from disk`);
      }
    } catch (error) {
      console.error("Failed to load teams:", error);
    }
  }

  private save(): void {
    try {
      const dir = dirname(this.filePath);
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
      const data = {
        teams: Array.from(this.teams.values()),
        teamAgents: Object.fromEntries(this.teamAgents),
      };
      writeFileSync(this.filePath, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error("Failed to save teams:", error);
    }
  }

  create(name: string, ownerId: string, description?: string): Team {
    const now = new Date().toISOString();
    const team: Team = {
      id: `team-${nanoid(12)}`,
      name,
      description,
      ownerId,
      members: [
        {
          userId: ownerId,
          role: "owner",
          joinedAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    this.teams.set(team.id, team);
    this.save();
    return team;
  }

  get(id: string): Team | undefined {
    return this.teams.get(id);
  }

  list(): Team[] {
    return Array.from(this.teams.values());
  }

  listByUser(userId: string): Team[] {
    return Array.from(this.teams.values()).filter((team) =>
      team.members.some((m) => m.userId === userId)
    );
  }

  update(id: string, updates: { name?: string; description?: string }): Team | undefined {
    const team = this.teams.get(id);
    if (!team) return undefined;

    const updated: Team = {
      ...team,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.teams.set(id, updated);
    this.save();
    return updated;
  }

  delete(id: string): boolean {
    const deleted = this.teams.delete(id);
    if (deleted) {
      this.save();
    }
    return deleted;
  }

  // Member management
  addMember(teamId: string, userId: string, role: TeamRole = "member"): Team | undefined {
    const team = this.teams.get(teamId);
    if (!team) return undefined;

    // Check if already a member
    if (team.members.some((m) => m.userId === userId)) {
      return team;
    }

    const member: TeamMember = {
      userId,
      role,
      joinedAt: new Date().toISOString(),
    };
    team.members.push(member);
    team.updatedAt = new Date().toISOString();
    this.teams.set(teamId, team);
    this.save();
    return team;
  }

  removeMember(teamId: string, userId: string): Team | undefined {
    const team = this.teams.get(teamId);
    if (!team) return undefined;

    // Cannot remove owner
    if (team.ownerId === userId) {
      return undefined;
    }

    // Check if user is actually a member
    const isMember = team.members.some((m) => m.userId === userId);
    if (!isMember) {
      return undefined;
    }

    team.members = team.members.filter((m) => m.userId !== userId);
    team.updatedAt = new Date().toISOString();
    this.teams.set(teamId, team);
    this.save();
    return team;
  }

  updateMemberRole(teamId: string, userId: string, role: TeamRole): Team | undefined {
    const team = this.teams.get(teamId);
    if (!team) return undefined;

    const member = team.members.find((m) => m.userId === userId);
    if (!member) return undefined;

    // Cannot change owner's role
    if (team.ownerId === userId && role !== "owner") {
      return undefined;
    }

    member.role = role;
    team.updatedAt = new Date().toISOString();
    this.teams.set(teamId, team);
    this.save();
    return team;
  }

  getMemberRole(teamId: string, userId: string): TeamRole | undefined {
    const team = this.teams.get(teamId);
    if (!team) return undefined;

    const member = team.members.find((m) => m.userId === userId);
    return member?.role;
  }

  isMember(teamId: string, userId: string): boolean {
    const team = this.teams.get(teamId);
    if (!team) return false;
    return team.members.some((m) => m.userId === userId);
  }

  isAdminOrOwner(teamId: string, userId: string): boolean {
    const role = this.getMemberRole(teamId, userId);
    return role === "owner" || role === "admin";
  }

  // Agent assignment methods (master only)
  assignAgent(teamId: string, agentId: string, assignedBy: string): TeamAgent | undefined {
    const team = this.teams.get(teamId);
    if (!team) return undefined;

    const agents = this.teamAgents.get(teamId) || [];

    // Check if already assigned
    if (agents.some(a => a.agentId === agentId)) {
      return agents.find(a => a.agentId === agentId);
    }

    const assignment: TeamAgent = {
      teamId,
      agentId,
      assignedBy,
      assignedAt: new Date().toISOString(),
    };
    agents.push(assignment);
    this.teamAgents.set(teamId, agents);
    this.save();
    return assignment;
  }

  unassignAgent(teamId: string, agentId: string): boolean {
    const agents = this.teamAgents.get(teamId);
    if (!agents) return false;

    const filtered = agents.filter(a => a.agentId !== agentId);
    if (filtered.length === agents.length) return false;

    this.teamAgents.set(teamId, filtered);
    this.save();
    return true;
  }

  getTeamAgents(teamId: string): TeamAgent[] {
    return this.teamAgents.get(teamId) || [];
  }

  getAgentTeams(agentId: string): string[] {
    const teamIds: string[] = [];
    for (const [teamId, agents] of this.teamAgents) {
      if (agents.some(a => a.agentId === agentId)) {
        teamIds.push(teamId);
      }
    }
    return teamIds;
  }

  getAllTeamAgents(): TeamAgent[] {
    const all: TeamAgent[] = [];
    for (const agents of this.teamAgents.values()) {
      all.push(...agents);
    }
    return all;
  }

  cleanupStaleAgents(): { removed: number; details: string[] } {
    if (!this.agentRegistry) {
      return { removed: 0, details: [] };
    }

    const details: string[] = [];
    let removed = 0;

    for (const [teamId, assignments] of this.teamAgents) {
      const validAssignments = assignments.filter((a) => {
        const isKnown = this.agentRegistry!.isKnown(a.agentId);
        if (!isKnown) {
          const team = this.teams.get(teamId);
          details.push(`Removed ${a.agentId} from team ${team?.name || teamId}`);
          removed++;
        }
        return isKnown;
      });
      this.teamAgents.set(teamId, validAssignments);
    }

    if (removed > 0) {
      this.save();
    }

    return { removed, details };
  }
}
