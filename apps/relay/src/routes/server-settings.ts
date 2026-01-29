import type { FastifyInstance } from "fastify";
import type { ServerSettingsStore } from "../store/server-settings-store.js";
import { masterAuthMiddleware } from "../middleware/auth.js";

interface UpdateSettingsBody {
  corsOrigins?: string[];
  webBaseUrl?: string;
  allowedHosts?: string[];
}

interface AddItemBody {
  value: string;
}

export function serverSettingsRoutes(
  app: FastifyInstance,
  settingsStore: ServerSettingsStore
) {
  // Register as a scoped plugin
  app.register(async function (scopedApp) {
    // All routes require master authentication
    scopedApp.addHook("preHandler", masterAuthMiddleware);

    // GET /server/settings - Get all server settings
    scopedApp.get("/server/settings", async () => {
      const settings = settingsStore.getAll();
      const overrides = settingsStore.getEnvOverrides();
      return {
        settings,
        envOverrides: overrides,
        message: "일부 설정은 환경변수로 재정의되어 있습니다",
      };
    });

    // PUT /server/settings - Update all settings
    scopedApp.put<{ Body: UpdateSettingsBody }>(
      "/server/settings",
      async (request, reply) => {
        const { corsOrigins, webBaseUrl, allowedHosts } = request.body;

        const updated = settingsStore.update({
          corsOrigins,
          webBaseUrl,
          allowedHosts,
        });

        return {
          settings: updated,
          envOverrides: settingsStore.getEnvOverrides(),
          message: "설정이 저장되었습니다. 일부 변경사항은 서버 재시작 후 적용됩니다.",
        };
      }
    );

    // POST /server/settings/cors - Add CORS origin
    scopedApp.post<{ Body: AddItemBody }>(
      "/server/settings/cors",
      async (request, reply) => {
        const { value } = request.body;
        if (!value || !value.trim()) {
          return reply.status(400).send({ error: "value_required" });
        }

        // Basic URL validation
        try {
          new URL(value.trim());
        } catch {
          return reply.status(400).send({ error: "invalid_url_format" });
        }

        const updated = settingsStore.addCorsOrigin(value.trim());
        return { settings: updated };
      }
    );

    // DELETE /server/settings/cors/:origin - Remove CORS origin
    scopedApp.delete<{ Params: { origin: string } }>(
      "/server/settings/cors/:origin",
      async (request) => {
        const origin = decodeURIComponent(request.params.origin);
        const updated = settingsStore.removeCorsOrigin(origin);
        return { settings: updated };
      }
    );

    // POST /server/settings/hosts - Add allowed host
    scopedApp.post<{ Body: AddItemBody }>(
      "/server/settings/hosts",
      async (request, reply) => {
        const { value } = request.body;
        if (!value || !value.trim()) {
          return reply.status(400).send({ error: "value_required" });
        }

        const updated = settingsStore.addAllowedHost(value.trim());
        return { settings: updated };
      }
    );

    // DELETE /server/settings/hosts/:host - Remove allowed host
    scopedApp.delete<{ Params: { host: string } }>(
      "/server/settings/hosts/:host",
      async (request) => {
        const host = decodeURIComponent(request.params.host);
        const updated = settingsStore.removeAllowedHost(host);
        return { settings: updated };
      }
    );

    // PATCH /server/settings/webBaseUrl - Update web base URL
    scopedApp.patch<{ Body: { webBaseUrl: string } }>(
      "/server/settings/webBaseUrl",
      async (request, reply) => {
        const { webBaseUrl } = request.body;
        if (!webBaseUrl || !webBaseUrl.trim()) {
          return reply.status(400).send({ error: "webBaseUrl_required" });
        }

        // Basic URL validation
        try {
          new URL(webBaseUrl.trim());
        } catch {
          return reply.status(400).send({ error: "invalid_url_format" });
        }

        const updated = settingsStore.update({ webBaseUrl: webBaseUrl.trim() });
        return {
          settings: updated,
          message: "Web 기본 URL이 업데이트되었습니다.",
        };
      }
    );

    // GET /server/settings/web-base-url - Get web base URL (public, no auth needed)
    // This is needed by frontend for invite URL generation
  });

  // Public endpoint for web base URL (no auth required)
  app.get("/server/web-base-url", async () => {
    return { webBaseUrl: settingsStore.getWebBaseUrl() };
  });
}
