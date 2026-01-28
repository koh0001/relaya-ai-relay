import type { FastifyInstance } from "fastify";
import type { ProjectStore } from "../store/project-store.js";
import type { Project, PermissionConfig, ProjectSource } from "@relaya/shared";

interface CreateProjectBody {
  id: string;
  name: string;
  source: ProjectSource;
  permissions?: PermissionConfig;
}

interface UpdateProjectBody {
  name?: string;
  source?: ProjectSource;
}

interface UpdatePermissionsBody {
  permissions: PermissionConfig;
}

export function projectRoutes(app: FastifyInstance, projectStore: ProjectStore) {
  // List all projects
  app.get("/projects", async () => {
    return projectStore.list();
  });

  // Get project by ID
  app.get<{ Params: { id: string } }>("/projects/:id", async (request, reply) => {
    const project = projectStore.get(request.params.id);
    if (!project) {
      return reply.status(404).send({ error: "project_not_found" });
    }
    return project;
  });

  // Create project
  app.post<{ Body: CreateProjectBody }>("/projects", async (request, reply) => {
    const { id, name, source, permissions } = request.body;

    if (!id || !name || !source) {
      return reply.status(400).send({ error: "missing_required_fields" });
    }

    // Check if project already exists
    if (projectStore.get(id)) {
      return reply.status(409).send({ error: "project_already_exists" });
    }

    // Use legacy create for backward compatibility (requires id)
    const project = projectStore.createLegacy({ id, name, source, permissions, createdAt: new Date().toISOString(), createdBy: "system", updatedAt: new Date().toISOString() });
    return reply.status(201).send(project);
  });

  // Update project
  app.put<{ Params: { id: string }; Body: UpdateProjectBody }>(
    "/projects/:id",
    async (request, reply) => {
      const project = projectStore.update(request.params.id, request.body);
      if (!project) {
        return reply.status(404).send({ error: "project_not_found" });
      }
      return project;
    }
  );

  // Update project permissions
  app.put<{ Params: { id: string }; Body: UpdatePermissionsBody }>(
    "/projects/:id/permissions",
    async (request, reply) => {
      const { permissions } = request.body;
      if (!permissions) {
        return reply.status(400).send({ error: "missing_permissions" });
      }

      const project = projectStore.updatePermissions(request.params.id, permissions);
      if (!project) {
        return reply.status(404).send({ error: "project_not_found" });
      }
      return project;
    }
  );

  // Delete project
  app.delete<{ Params: { id: string } }>("/projects/:id", async (request, reply) => {
    const deleted = projectStore.delete(request.params.id);
    if (!deleted) {
      return reply.status(404).send({ error: "project_not_found" });
    }
    return reply.status(204).send();
  });

  // Get default permissions
  app.get("/projects/defaults/permissions", async () => {
    return projectStore.getDefaultPermissions();
  });
}
