import type { FastifyInstance, preHandlerHookHandler } from "fastify";
import type { AuthStore } from "../store/auth-store.js";
import { generateAuthToken } from "@relaya/shared";

// Generate a random alphanumeric string
function generateSetupKey(length: number = 12): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  const randomValues = new Uint8Array(length);
  crypto.getRandomValues(randomValues);
  for (let i = 0; i < length; i++) {
    result += chars[randomValues[i] % chars.length];
  }
  return result;
}

// Module-level setup key (generated once on server start if needed)
let currentSetupKey: string | null = null;

/**
 * Get or generate the setup key
 */
export function getOrCreateSetupKey(authStore: AuthStore): string | null {
  // Only generate setup key if no master user exists
  if (authStore.hasMasterUser()) {
    return null;
  }
  if (!currentSetupKey) {
    currentSetupKey = generateSetupKey();
  }
  return currentSetupKey;
}

/**
 * Print the setup key to console with nice formatting
 */
export function printSetupKey(setupKey: string): void {
  const boxWidth = 50;
  const border = "=".repeat(boxWidth);
  const emptyLine = "|" + " ".repeat(boxWidth - 2) + "|";

  const centerText = (text: string): string => {
    const padding = boxWidth - 2 - text.length;
    const leftPad = Math.floor(padding / 2);
    const rightPad = padding - leftPad;
    return "|" + " ".repeat(leftPad) + text + " ".repeat(rightPad) + "|";
  };

  console.log("");
  console.log(border);
  console.log(emptyLine);
  console.log(centerText("MASTER SETUP REQUIRED"));
  console.log(emptyLine);
  console.log(centerText("Use this key to register the master user:"));
  console.log(emptyLine);
  console.log(centerText(setupKey));
  console.log(emptyLine);
  console.log(centerText("POST /master/register with credentials"));
  console.log(emptyLine);
  console.log(border);
  console.log("");
}

interface SetupAdminBody {
  setupKey: string;
  nickname: string;
}

export function setupRoutes(
  app: FastifyInstance,
  authStore: AuthStore,
  localhostMiddleware: preHandlerHookHandler
) {
  // Setup routes are localhost-only
  app.register(async function (setupApp) {
    setupApp.addHook("preHandler", localhostMiddleware);

    // GET /setup/status - returns setup status
    setupApp.get("/setup/status", async () => {
      return {
        needsSetup: !authStore.hasAdminUser(),
        hasAdmin: authStore.hasAdminUser(),
      };
    });

    // POST /setup/admin - register first admin
    setupApp.post<{ Body: SetupAdminBody }>("/setup/admin", async (request, reply) => {
      const { setupKey, nickname } = request.body || {};

      // Validate request
      if (!setupKey || typeof setupKey !== "string") {
        return reply.status(400).send({ error: "missing_setup_key" });
      }
      if (!nickname || typeof nickname !== "string" || nickname.length < 2) {
        return reply.status(400).send({ error: "invalid_nickname" });
      }

      // Check if admin already exists
      if (authStore.hasAdminUser()) {
        return reply.status(400).send({ error: "admin_already_exists" });
      }

      // Validate setup key
      if (!currentSetupKey || setupKey !== currentSetupKey) {
        return reply.status(401).send({ error: "invalid_setup_key" });
      }

      // Create admin user
      const user = authStore.createUser(nickname, "admin");

      // Clear the setup key after successful registration
      currentSetupKey = null;

      // Generate token
      const token = generateAuthToken(user.id, user.nickname, user.role);

      return reply.status(201).send({
        token,
        userId: user.id,
        nickname: user.nickname,
        role: user.role,
      });
    });
  });
}
