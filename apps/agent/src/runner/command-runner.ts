import { spawn, type SpawnOptions } from "node:child_process";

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

const isWindows = process.platform === "win32";

// 인자를 안전하게 이스케이프 (Windows shell 용)
function escapeArg(arg: string): string {
  if (!/[\s"']/.test(arg)) return arg;
  return `"${arg.replace(/"/g, '\\"')}"`;
}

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

      // Windows: shell로 실행하되 명령어와 인자를 하나의 문자열로 결합
      // Unix: shell 없이 직접 실행
      let child;

      if (isWindows) {
        // Windows에서는 명령어를 하나의 문자열로 결합하여 shell로 실행
        const fullCommand = [entry.command, ...args.map(escapeArg)].join(" ");
        child = spawn(fullCommand, [], {
          cwd: this.workspaceRoot,
          shell: true,
          timeout: entry.timeout,
          env: { ...process.env, NODE_ENV: "production" },
          windowsHide: true,
        });
      } else {
        // Unix: shell 없이 직접 실행
        child = spawn(entry.command, args, {
          cwd: this.workspaceRoot,
          shell: false,
          timeout: entry.timeout,
          env: { ...process.env, NODE_ENV: "production" },
        });
      }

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
