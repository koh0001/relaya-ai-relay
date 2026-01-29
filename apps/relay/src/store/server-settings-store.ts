import fs from "node:fs";
import path from "node:path";

export interface ServerSettings {
  corsOrigins: string[];
  webBaseUrl: string;
  allowedHosts: string[];
}

const DEFAULT_SETTINGS: ServerSettings = {
  corsOrigins: ["http://localhost:5173"],
  webBaseUrl: "http://localhost:5173",
  allowedHosts: ["localhost"],
};

export class ServerSettingsStore {
  private settings: ServerSettings;
  private dataFilePath: string;
  private saveTimeout: NodeJS.Timeout | null = null;

  constructor(dataDir: string = "./data") {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.dataFilePath = path.join(dataDir, "server-settings.json");
    this.settings = { ...DEFAULT_SETTINGS };
    this.load();
  }

  private load(): void {
    try {
      if (fs.existsSync(this.dataFilePath)) {
        const data = JSON.parse(fs.readFileSync(this.dataFilePath, "utf-8")) as Partial<ServerSettings>;
        this.settings = {
          corsOrigins: data.corsOrigins || DEFAULT_SETTINGS.corsOrigins,
          webBaseUrl: data.webBaseUrl || DEFAULT_SETTINGS.webBaseUrl,
          allowedHosts: data.allowedHosts || DEFAULT_SETTINGS.allowedHosts,
        };
        console.log("Loaded server settings from disk");
      }
    } catch (err) {
      console.error("Failed to load server settings:", err);
    }
  }

  private scheduleSave(): void {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
    this.saveTimeout = setTimeout(() => this.save(), 500);
  }

  private save(): void {
    try {
      fs.writeFileSync(this.dataFilePath, JSON.stringify(this.settings, null, 2));
      console.log("Server settings saved to disk");
    } catch (err) {
      console.error("Failed to save server settings:", err);
    }
  }

  getAll(): ServerSettings {
    // Override with environment variables if set
    const envCorsOrigins = process.env.CORS_ORIGINS?.split(",").map(o => o.trim()).filter(Boolean);
    const envWebBaseUrl = process.env.WEB_BASE_URL;

    return {
      corsOrigins: envCorsOrigins || this.settings.corsOrigins,
      webBaseUrl: envWebBaseUrl || this.settings.webBaseUrl,
      allowedHosts: this.settings.allowedHosts,
    };
  }

  getEnvOverrides(): { corsOrigins: boolean; webBaseUrl: boolean } {
    return {
      corsOrigins: !!process.env.CORS_ORIGINS,
      webBaseUrl: !!process.env.WEB_BASE_URL,
    };
  }

  getCorsOrigins(): string[] {
    const envCorsOrigins = process.env.CORS_ORIGINS?.split(",").map(o => o.trim()).filter(Boolean);
    return envCorsOrigins || this.settings.corsOrigins;
  }

  getWebBaseUrl(): string {
    return process.env.WEB_BASE_URL || this.settings.webBaseUrl;
  }

  getAllowedHosts(): string[] {
    return this.settings.allowedHosts;
  }

  update(settings: Partial<ServerSettings>): ServerSettings {
    if (settings.corsOrigins !== undefined) {
      this.settings.corsOrigins = settings.corsOrigins.filter(o => o.trim().length > 0);
    }
    if (settings.webBaseUrl !== undefined) {
      this.settings.webBaseUrl = settings.webBaseUrl.trim();
    }
    if (settings.allowedHosts !== undefined) {
      this.settings.allowedHosts = settings.allowedHosts.filter(h => h.trim().length > 0);
    }
    this.scheduleSave();
    return this.getAll();
  }

  addCorsOrigin(origin: string): ServerSettings {
    const trimmed = origin.trim();
    if (trimmed && !this.settings.corsOrigins.includes(trimmed)) {
      this.settings.corsOrigins.push(trimmed);
      this.scheduleSave();
    }
    return this.getAll();
  }

  removeCorsOrigin(origin: string): ServerSettings {
    this.settings.corsOrigins = this.settings.corsOrigins.filter(o => o !== origin);
    this.scheduleSave();
    return this.getAll();
  }

  addAllowedHost(host: string): ServerSettings {
    const trimmed = host.trim();
    if (trimmed && !this.settings.allowedHosts.includes(trimmed)) {
      this.settings.allowedHosts.push(trimmed);
      this.scheduleSave();
    }
    return this.getAll();
  }

  removeAllowedHost(host: string): ServerSettings {
    this.settings.allowedHosts = this.settings.allowedHosts.filter(h => h !== host);
    this.scheduleSave();
    return this.getAll();
  }
}
