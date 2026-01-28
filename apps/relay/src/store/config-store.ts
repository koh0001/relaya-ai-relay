import fs from "node:fs";
import path from "node:path";

interface ConfigStoreData {
  apiKey?: string;
}

export type AiSource = "env" | "admin" | "none";

export class ConfigStore {
  private apiKey: string | null = null;
  private dataFilePath: string;
  private saveTimeout: NodeJS.Timeout | null = null;

  constructor(dataDir: string = "./data") {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.dataFilePath = path.join(dataDir, "config.json");
    this.load();
  }

  private load(): void {
    try {
      if (fs.existsSync(this.dataFilePath)) {
        const data = JSON.parse(fs.readFileSync(this.dataFilePath, "utf-8")) as ConfigStoreData;
        this.apiKey = data.apiKey || null;
        console.log("Loaded config from disk");
      }
    } catch (err) {
      console.error("Failed to load config store:", err);
    }
  }

  private scheduleSave(): void {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
    this.saveTimeout = setTimeout(() => this.save(), 1000);
  }

  private save(): void {
    try {
      const data: ConfigStoreData = {};
      if (this.apiKey) {
        data.apiKey = this.apiKey;
      }
      fs.writeFileSync(this.dataFilePath, JSON.stringify(data, null, 2));
    } catch (err) {
      console.error("Failed to save config store:", err);
    }
  }

  /**
   * Get the API key. Checks environment variables first, then stored config.
   */
  getApiKey(): string | null {
    // Check environment variables first
    const envKey = process.env.CLAUDE_API_KEY || process.env.ANTHROPIC_API_KEY;
    if (envKey) {
      return envKey;
    }
    // Fall back to stored key
    return this.apiKey;
  }

  /**
   * Set the API key (stored in config.json)
   */
  setApiKey(key: string): void {
    this.apiKey = key;
    this.scheduleSave();
  }

  /**
   * Check if an API key is available from any source
   */
  hasApiKey(): boolean {
    return this.getApiKey() !== null;
  }

  /**
   * Get the source of the API key
   */
  getAiSource(): AiSource {
    if (process.env.CLAUDE_API_KEY || process.env.ANTHROPIC_API_KEY) {
      return "env";
    }
    if (this.apiKey) {
      return "admin";
    }
    return "none";
  }
}
