import { query } from "@anthropic-ai/claude-agent-sdk";
import type {
  DevJobProgress,
  DevJobResult,
  PermissionConfig,
  ToolType,
} from "@relaya/shared";

export interface DevJobRequest {
  prompt: string;
  workingDirectory: string;
  permissions: PermissionConfig;
}

type ProgressCallback = (event: DevJobProgress) => void;

export class ClaudeCodeRunner {
  async run(
    job: DevJobRequest,
    onProgress?: ProgressCallback
  ): Promise<DevJobResult> {
    const filesChanged: string[] = [];
    let summary = "";

    try {
      // Map tool types to SDK format
      const allowedTools = job.permissions.allowedTools as ToolType[];

      for await (const message of query({
        prompt: job.prompt,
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
      return {
        success: false,
        filesChanged,
        summary: `Error: ${errorMessage}`,
      };
    }
  }
}
