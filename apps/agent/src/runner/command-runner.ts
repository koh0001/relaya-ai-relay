import { spawn } from "node:child_process";

export interface AllowlistEntry {
  command: string;
  args: string[];
  timeout: number;
}

export interface RunResult {
  success: boolean;
  exitCode: number;
  error?: string;
  duration: number;
}

type LogCallback = (stream: "stdout" | "stderr", data: string) => void;

export class CommandRunner {
  constructor(
    private allowlist: Record<string, AllowlistEntry>,
    private workspaceRoot: string
  ) {}

  async run(
    commandId: string,
    extraArgs: string[],
    onLog?: LogCallback
  ): Promise<RunResult> {
    const startTime = Date.now();
    const entry = this.allowlist[commandId];

    if (!entry) {
      return {
        success: false,
        exitCode: -1,
        error: `Command "${commandId}" is not in allowlist`,
        duration: Date.now() - startTime,
      };
    }

    return new Promise((resolve) => {
      const args = [...entry.args, ...extraArgs];

      const child = spawn(entry.command, args, {
        cwd: this.workspaceRoot,
        shell: true,
        timeout: entry.timeout,
        env: { ...process.env, NODE_ENV: "production" },
      });

      child.stdout?.on("data", (data: Buffer) => {
        onLog?.("stdout", data.toString());
      });

      child.stderr?.on("data", (data: Buffer) => {
        onLog?.("stderr", data.toString());
      });

      child.on("error", (err) => {
        resolve({
          success: false,
          exitCode: -1,
          error: err.message,
          duration: Date.now() - startTime,
        });
      });

      child.on("close", (code) => {
        resolve({
          success: code === 0,
          exitCode: code ?? -1,
          duration: Date.now() - startTime,
        });
      });
    });
  }
}
