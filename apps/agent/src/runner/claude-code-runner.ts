import { query } from "@anthropic-ai/claude-agent-sdk";
import type {
  DevJobProgress,
  DevJobResult,
  PermissionConfig,
  ToolType,
} from "@relaya/shared";
import type { SkillsLoader, LoadedSkill } from "../skills/index.js";

export interface DevJobRequest {
  prompt: string;
  workingDirectory: string;
  permissions: PermissionConfig;
}

type ProgressCallback = (event: DevJobProgress) => void;

export class ClaudeCodeRunner {
  private skillsLoader?: SkillsLoader;

  constructor(skillsLoader?: SkillsLoader) {
    this.skillsLoader = skillsLoader;
  }

  /**
   * Skills 컨텍스트 문자열 생성
   */
  private buildSkillsContext(skills: LoadedSkill[]): string {
    if (skills.length === 0) return "";

    const skillsText = skills
      .map((s) => {
        const header = `### ${s.name}`;
        const desc = s.frontmatter?.description
          ? `\n${s.frontmatter.description}`
          : "";
        return `${header}${desc}\n\n${s.content}`;
      })
      .join("\n\n---\n\n");

    return `## Relevant Skills & Guidelines

The following skills and guidelines are available for this project. Use them to ensure code follows project conventions:

${skillsText}`;
  }

  async run(
    job: DevJobRequest,
    onProgress?: ProgressCallback
  ): Promise<DevJobResult> {
    const filesChanged: string[] = [];
    let summary = "";

    try {
      // Skills 컨텍스트 준비
      let enhancedPrompt = job.prompt;
      if (this.skillsLoader) {
        const keywords = this.skillsLoader.extractKeywords(job.prompt);
        const relevantSkills = this.skillsLoader.findByKeyword(keywords);

        if (relevantSkills.length > 0) {
          const skillsContext = this.buildSkillsContext(relevantSkills);
          enhancedPrompt = `${skillsContext}\n\n---\n\n${job.prompt}`;
          onProgress?.({
            type: "status",
            message: `Found ${relevantSkills.length} relevant skill(s): ${relevantSkills.map((s) => s.name).join(", ")}`,
          });
        }
      }

      // Map tool types to SDK format
      const allowedTools = job.permissions.allowedTools as ToolType[];

      console.log("[ClaudeCodeRunner] Starting query with:");
      console.log("  - cwd:", job.workingDirectory);
      console.log("  - allowedTools:", allowedTools);
      console.log("  - prompt:", enhancedPrompt.slice(0, 100) + "...");

      for await (const message of query({
        prompt: enhancedPrompt,
        options: {
          cwd: job.workingDirectory,
          allowedTools,
          permissionMode: "acceptEdits",
        },
      })) {
        // Handle different message types
        if (message.type === "assistant" && message.message?.content) {
          for (const block of message.message.content) {
            if (block.type === "tool_use") {
              onProgress?.({
                type: "status",
                message: `Using ${block.name}...`,
              });

              // Track file changes
              if (block.name === "Edit" || block.name === "Write") {
                const filePath =
                  (block.input as { file_path?: string })?.file_path ||
                  "unknown";
                if (!filesChanged.includes(filePath)) {
                  filesChanged.push(filePath);
                  onProgress?.({
                    type: "file_changed",
                    filePath,
                  });
                }
              }
            }

            if (block.type === "text") {
              onProgress?.({
                type: "text",
                content: block.text,
              });
            }
          }
        }

        // Capture final result
        if ("result" in message && typeof message.result === "string") {
          summary = message.result;
        }
      }

      return {
        success: true,
        filesChanged,
        summary: summary || "Task completed",
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error("[ClaudeCodeRunner] Error:", errorMessage);
      if (error instanceof Error && error.stack) {
        console.error("[ClaudeCodeRunner] Stack:", error.stack);
      }
      return {
        success: false,
        filesChanged,
        summary: `Error: ${errorMessage}`,
      };
    }
  }
}
