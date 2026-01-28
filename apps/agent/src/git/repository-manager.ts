import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { ProjectSource } from "@relaya/shared";

interface GitResult {
  success: boolean;
  output: string;
  error?: string;
}

export class RepositoryManager {
  constructor(private workspaceRoot: string) {}

  /**
   * Get the working directory for a project
   */
  getProjectPath(projectId: string, source: ProjectSource): string {
    if (source.type === "local") {
      return source.path;
    }
    // Git projects are cloned to workspace/{projectId}
    return join(this.workspaceRoot, projectId);
  }

  /**
   * Ensure the project is ready to work on
   * - For local projects: just verify the path exists
   * - For git projects: clone or pull
   */
  async ensureReady(projectId: string, source: ProjectSource): Promise<GitResult> {
    if (source.type === "local") {
      if (!existsSync(source.path)) {
        return {
          success: false,
          output: "",
          error: `Local path does not exist: ${source.path}`,
        };
      }
      return { success: true, output: "Local project ready" };
    }

    // Git project
    const projectPath = this.getProjectPath(projectId, source);

    if (existsSync(join(projectPath, ".git"))) {
      // Already cloned, pull latest
      return this.pull(projectPath, source.branch);
    }

    // Clone the repository
    return this.clone(source.url, projectPath, source.branch);
  }

  /**
   * Clone a repository
   */
  private async clone(url: string, targetPath: string, branch: string): Promise<GitResult> {
    return this.runGit(this.workspaceRoot, [
      "clone",
      "--branch",
      branch,
      "--single-branch",
      url,
      targetPath,
    ]);
  }

  /**
   * Pull latest changes
   */
  private async pull(repoPath: string, branch: string): Promise<GitResult> {
    // First checkout the branch
    const checkout = await this.runGit(repoPath, ["checkout", branch]);
    if (!checkout.success) {
      return checkout;
    }

    // Then pull
    return this.runGit(repoPath, ["pull", "origin", branch]);
  }

  /**
   * Create a new branch for the task
   */
  async createBranch(repoPath: string, branchName: string): Promise<GitResult> {
    return this.runGit(repoPath, ["checkout", "-b", branchName]);
  }

  /**
   * Commit changes
   */
  async commit(repoPath: string, message: string): Promise<GitResult> {
    // Stage all changes
    const add = await this.runGit(repoPath, ["add", "-A"]);
    if (!add.success) {
      return add;
    }

    // Check if there are changes to commit
    const status = await this.runGit(repoPath, ["status", "--porcelain"]);
    if (!status.output.trim()) {
      return { success: true, output: "No changes to commit" };
    }

    // Commit
    return this.runGit(repoPath, ["commit", "-m", message]);
  }

  /**
   * Push to remote
   */
  async push(repoPath: string, branchName: string): Promise<GitResult> {
    return this.runGit(repoPath, ["push", "-u", "origin", branchName]);
  }

  /**
   * Get current branch name
   */
  async getCurrentBranch(repoPath: string): Promise<string | null> {
    const result = await this.runGit(repoPath, ["rev-parse", "--abbrev-ref", "HEAD"]);
    return result.success ? result.output.trim() : null;
  }

  /**
   * Run a git command
   */
  private runGit(cwd: string, args: string[]): Promise<GitResult> {
    return new Promise((resolve) => {
      const child = spawn("git", args, {
        cwd,
        shell: process.platform === "win32",
      });

      let stdout = "";
      let stderr = "";

      child.stdout?.on("data", (data: Buffer) => {
        stdout += data.toString();
      });

      child.stderr?.on("data", (data: Buffer) => {
        stderr += data.toString();
      });

      child.on("error", (err) => {
        resolve({
          success: false,
          output: stdout,
          error: err.message,
        });
      });

      child.on("close", (code) => {
        resolve({
          success: code === 0,
          output: stdout,
          error: code !== 0 ? stderr : undefined,
        });
      });
    });
  }
}
