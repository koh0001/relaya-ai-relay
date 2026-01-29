import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { nanoid } from "nanoid";
import type { Project, PermissionConfig, CreateProjectInput, UpdateProjectInput } from "@relaya/shared";

const DEFAULT_PERMISSIONS: PermissionConfig = {
  allowedTools: ["Read", "Edit", "Write"],
  bashCommands: ["build", "test", "lint"],
};

export class ProjectStore {
  private projects: Map<string, Project> = new Map();
  private filePath: string;

  constructor(dataDir: string = "./data") {
    this.filePath = join(dataDir, "projects.json");
    this.load();
  }

  private load(): void {
    try {
      if (existsSync(this.filePath)) {
        const data = JSON.parse(readFileSync(this.filePath, "utf-8"));
        for (const project of data.projects || []) {
          this.projects.set(project.id, project);
        }
        console.log(`Loaded ${this.projects.size} projects from disk`);
      }
    } catch (error) {
      console.error("Failed to load projects:", error);
    }
  }

  private save(): void {
    try {
      const data = {
        projects: Array.from(this.projects.values()),
      };
      writeFileSync(this.filePath, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error("Failed to save projects:", error);
    }
  }

  create(data: CreateProjectInput, createdBy: string): Project {
    const now = new Date().toISOString();
    const project: Project = {
      id: `proj-${nanoid(12)}`,
      name: data.name,
      description: data.description,
      teamId: data.teamId,
      agentId: data.agentId,
      source: data.source,
      permissions: data.permissions || DEFAULT_PERMISSIONS,
      createdAt: now,
      createdBy,
      updatedAt: now,
    };
    this.projects.set(project.id, project);
    this.save();
    return project;
  }

  // Legacy method for backward compatibility
  createLegacy(project: Omit<Project, "permissions"> & { permissions?: PermissionConfig }): Project {
    const fullProject: Project = {
      ...project,
      permissions: project.permissions || DEFAULT_PERMISSIONS,
    };
    this.projects.set(fullProject.id, fullProject);
    this.save();
    return fullProject;
  }

  get(id: string): Project | undefined {
    return this.projects.get(id);
  }

  update(id: string, data: UpdateProjectInput): Project | undefined {
    const project = this.projects.get(id);
    if (!project) return undefined;

    const updated: Project = {
      ...project,
      ...data,
      updatedAt: new Date().toISOString(),
    };
    this.projects.set(id, updated);
    this.save();
    return updated;
  }

  updatePermissions(id: string, permissions: PermissionConfig): Project | undefined {
    return this.update(id, { permissions });
  }

  delete(id: string): boolean {
    const deleted = this.projects.delete(id);
    if (deleted) {
      this.save();
    }
    return deleted;
  }

  list(): Project[] {
    return Array.from(this.projects.values());
  }

  getByAgentId(agentId: string): Project[] {
    return Array.from(this.projects.values()).filter(p => p.agentId === agentId);
  }

  findByAgentAndName(agentId: string, name: string): Project | undefined {
    return Array.from(this.projects.values()).find(
      p => p.agentId === agentId && p.name === name
    );
  }

  getByTeam(teamId: string): Project[] {
    return Array.from(this.projects.values()).filter(p => p.teamId === teamId);
  }

  getByAgent(agentId: string): Project[] {
    return Array.from(this.projects.values()).filter(p => p.agentId === agentId);
  }

  setAgent(projectId: string, agentId: string | null): Project | undefined {
    const project = this.projects.get(projectId);
    if (!project) return undefined;

    const updated: Project = {
      ...project,
      agentId: agentId || undefined,
      updatedAt: new Date().toISOString(),
    };
    this.projects.set(projectId, updated);
    this.save();
    return updated;
  }

  getDefaultPermissions(): PermissionConfig {
    return { ...DEFAULT_PERMISSIONS };
  }
}
