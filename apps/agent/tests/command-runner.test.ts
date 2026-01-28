import { describe, it, expect, vi } from "vitest";
import { CommandRunner, type AllowlistEntry } from "../src/runner/command-runner.js";

describe("CommandRunner", () => {
  const workspaceRoot = process.cwd();
  const allowlist: Record<string, AllowlistEntry> = {
    echo: { command: "echo", args: ["hello"], timeout: 5000 },
    test: { command: "npm", args: ["test"], timeout: 60000 },
  };

  it("rejects unknown command", async () => {
    const runner = new CommandRunner(allowlist, workspaceRoot);
    const result = await runner.run("unknown", []);

    expect(result.success).toBe(false);
    expect(result.error).toContain("not in allowlist");
  });

  it("executes allowed command", async () => {
    const runner = new CommandRunner(allowlist, workspaceRoot);
    const logs: string[] = [];

    const result = await runner.run("echo", [], (stream, data) => {
      logs.push(`${stream}: ${data}`);
    });

    expect(result.success).toBe(true);
    expect(result.exitCode).toBe(0);
  });

  it("passes additional args", async () => {
    const allowlistWithArgs: Record<string, AllowlistEntry> = {
      echo: { command: "echo", args: [], timeout: 5000 },
    };
    const runner = new CommandRunner(allowlistWithArgs, workspaceRoot);
    const logs: string[] = [];

    await runner.run("echo", ["test", "message"], (stream, data) => {
      logs.push(data.trim());
    });

    expect(logs.join(" ")).toContain("test message");
  });
});
