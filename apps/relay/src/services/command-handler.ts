import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

// Types
export type CommandId = "build" | "test" | "lint" | "agents" | "health" | "help" | "menu";

export type BotStyle = "cute" | "formal" | "friendly" | "tsundere" | "butler";

export interface Choice {
  label: string;
  command: CommandId;
}

export interface CommandResult {
  content: string;
  choices?: Choice[];
}

interface Command {
  id: CommandId;
  keywords: string[];
  action: (style: BotStyle) => Promise<CommandResult>;
}

// Bot style messages
const BOT_MESSAGES: Record<BotStyle, Record<string, string>> = {
  cute: {
    buildStart: "빌드 시작할게~ 잠깐만! ⏳",
    buildSuccess: "빌드 완료됐어! 잘됐다냥~ 🎉",
    buildFail: "앗... 빌드가 실패했어 ㅠㅠ 에러 확인해줘~",
    testStart: "테스트 돌려볼게~ 기다려! 🧪",
    testSuccess: "테스트 다 통과했어! 대단해~ ✨",
    testFail: "테스트가 실패했어... 확인해봐~",
    lintStart: "린트 검사 시작! 코드 예쁘게 만들자~ 🔍",
    lintSuccess: "린트 통과! 코드가 깔끔해~ 💖",
    lintFail: "린트 오류 있어... 고쳐줘~",
    healthOk: "서버 건강해! 모두 정상이야~ 💚",
    healthBad: "서버에 문제가 있는 것 같아...",
    agentsNone: "연결된 에이전트가 없어~ 🤖",
    agentsList: "연결된 에이전트들이야~",
    unknownCommand: "잘 모르겠어~ 이것들 중에 골라줄래? 😊",
    helpTitle: "내가 할 수 있는 것들이야~",
  },
  formal: {
    buildStart: "빌드를 시작하겠습니다. 잠시만 기다려 주세요.",
    buildSuccess: "빌드가 성공적으로 완료되었습니다.",
    buildFail: "빌드가 실패했습니다. 오류 내용을 확인해 주세요.",
    testStart: "테스트를 실행하겠습니다. 잠시만 기다려 주세요.",
    testSuccess: "모든 테스트가 통과했습니다.",
    testFail: "일부 테스트가 실패했습니다. 확인해 주세요.",
    lintStart: "코드 린트 검사를 시작하겠습니다.",
    lintSuccess: "린트 검사가 완료되었습니다. 문제가 없습니다.",
    lintFail: "린트 오류가 발견되었습니다. 수정이 필요합니다.",
    healthOk: "서버가 정상 작동 중입니다.",
    healthBad: "서버에 문제가 발생했습니다.",
    agentsNone: "현재 연결된 에이전트가 없습니다.",
    agentsList: "연결된 에이전트 목록입니다.",
    unknownCommand: "요청을 이해하지 못했습니다. 아래에서 선택해 주세요.",
    helpTitle: "사용 가능한 명령어 목록입니다.",
  },
  friendly: {
    buildStart: "빌드 시작할게요! 조금만 기다려 주세요~",
    buildSuccess: "빌드 완료됐어요! 성공이에요~",
    buildFail: "아, 빌드가 실패했어요... 에러 확인해 볼게요.",
    testStart: "테스트 돌려볼게요! 잠시만요~",
    testSuccess: "테스트 다 통과했어요! 좋아요~",
    testFail: "테스트가 실패했어요. 확인해 보세요!",
    lintStart: "린트 검사 시작할게요!",
    lintSuccess: "린트 통과! 코드가 깔끔해요~",
    lintFail: "린트 오류가 있어요. 수정이 필요해요!",
    healthOk: "서버 상태 좋아요! 모두 정상이에요~",
    healthBad: "서버에 문제가 있는 것 같아요...",
    agentsNone: "연결된 에이전트가 없어요~",
    agentsList: "연결된 에이전트들이에요!",
    unknownCommand: "잘 모르겠어요. 이것들 중에 골라 주세요!",
    helpTitle: "제가 도와드릴 수 있는 것들이에요!",
  },
  tsundere: {
    buildStart: "빌드? 뭐, 해줄 수는 있지... 기다려!",
    buildSuccess: "흥, 빌드 성공이야. 당연한 거 아니겠어?",
    buildFail: "빌드가 실패했잖아! 제대로 좀 해!",
    testStart: "테스트? 귀찮지만... 해줄게!",
    testSuccess: "테스트 통과야. 별거 아니야, 흥.",
    testFail: "테스트 실패! 코드 제대로 짠 거 맞아?!",
    lintStart: "린트? 알았어, 잠깐만 기다려봐!",
    lintSuccess: "린트 통과. 뭐, 나쁘지 않네.",
    lintFail: "린트 오류야! 코드 좀 정리해!",
    healthOk: "서버? 당연히 멀쩡하지! 뭘 걱정해.",
    healthBad: "서버가 이상해... 뭐 한 거야?!",
    agentsNone: "에이전트? 아무도 없어. 왜 물어봐?",
    agentsList: "에이전트 목록이야. 궁금했어?",
    unknownCommand: "뭐라는 거야? 이것 중에서 골라!",
    helpTitle: "할 수 있는 건 이거야. 잘 봐!",
  },
  butler: {
    buildStart: "빌드를 실행해 드리겠습니다, 주인님.",
    buildSuccess: "빌드가 완료되었습니다, 주인님. 성공입니다.",
    buildFail: "송구합니다, 주인님. 빌드가 실패했습니다.",
    testStart: "테스트를 실행해 드리겠습니다, 주인님.",
    testSuccess: "모든 테스트가 통과했습니다, 주인님.",
    testFail: "죄송합니다, 주인님. 일부 테스트가 실패했습니다.",
    lintStart: "린트 검사를 진행해 드리겠습니다, 주인님.",
    lintSuccess: "린트 검사가 완료되었습니다, 주인님. 이상 없습니다.",
    lintFail: "주인님, 린트 오류가 발견되었습니다.",
    healthOk: "서버가 정상 작동 중입니다, 주인님.",
    healthBad: "주인님, 서버에 문제가 발생한 것 같습니다.",
    agentsNone: "현재 연결된 에이전트가 없습니다, 주인님.",
    agentsList: "연결된 에이전트 목록을 보여드리겠습니다, 주인님.",
    unknownCommand: "말씀을 이해하지 못했습니다, 주인님. 아래에서 선택해 주시겠습니까?",
    helpTitle: "제가 도와드릴 수 있는 명령어 목록입니다, 주인님.",
  },
};

// Helper function to get message based on style
function getMessage(style: BotStyle, key: string): string {
  return BOT_MESSAGES[style][key] || BOT_MESSAGES.friendly[key];
}

// Execute shell command
async function runCommand(command: string): Promise<{ success: boolean; output: string }> {
  try {
    const { stdout, stderr } = await execAsync(command, {
      cwd: process.cwd(),
      timeout: 300000, // 5 minutes timeout
    });
    return {
      success: true,
      output: stdout || stderr || "Command completed successfully",
    };
  } catch (error) {
    const execError = error as { stdout?: string; stderr?: string; message?: string };
    return {
      success: false,
      output: execError.stderr || execError.stdout || execError.message || "Command failed",
    };
  }
}

// Main menu choices
const MAIN_MENU_CHOICES: Choice[] = [
  { label: "빌드 실행", command: "build" },
  { label: "테스트 실행", command: "test" },
  { label: "린트 검사", command: "lint" },
  { label: "에이전트 목록", command: "agents" },
  { label: "서버 상태", command: "health" },
  { label: "도움말", command: "help" },
];

// Command definitions
const commands: Command[] = [
  {
    id: "build",
    keywords: ["빌드", "build", "컴파일", "compile", "번들", "bundle"],
    action: async (style: BotStyle): Promise<CommandResult> => {
      const result = await runCommand("pnpm build");
      const messageKey = result.success ? "buildSuccess" : "buildFail";
      const content = `${getMessage(style, messageKey)}\n\n\`\`\`\n${truncateOutput(result.output)}\n\`\`\``;
      return {
        content,
        choices: MAIN_MENU_CHOICES,
      };
    },
  },
  {
    id: "test",
    keywords: ["테스트", "test", "테스팅", "testing", "검증"],
    action: async (style: BotStyle): Promise<CommandResult> => {
      const result = await runCommand("pnpm test");
      const messageKey = result.success ? "testSuccess" : "testFail";
      const content = `${getMessage(style, messageKey)}\n\n\`\`\`\n${truncateOutput(result.output)}\n\`\`\``;
      return {
        content,
        choices: MAIN_MENU_CHOICES,
      };
    },
  },
  {
    id: "lint",
    keywords: ["린트", "lint", "검사", "check", "eslint", "코드검사"],
    action: async (style: BotStyle): Promise<CommandResult> => {
      const result = await runCommand("pnpm lint");
      const messageKey = result.success ? "lintSuccess" : "lintFail";
      const content = `${getMessage(style, messageKey)}\n\n\`\`\`\n${truncateOutput(result.output)}\n\`\`\``;
      return {
        content,
        choices: MAIN_MENU_CHOICES,
      };
    },
  },
  {
    id: "agents",
    keywords: ["에이전트", "agent", "agents", "봇", "bot", "목록"],
    action: async (style: BotStyle): Promise<CommandResult> => {
      // This will be overridden when called with actual agent registry
      return {
        content: getMessage(style, "agentsNone"),
        choices: MAIN_MENU_CHOICES,
      };
    },
  },
  {
    id: "health",
    keywords: ["상태", "health", "헬스", "서버", "server", "status"],
    action: async (style: BotStyle): Promise<CommandResult> => {
      const content = getMessage(style, "healthOk");
      return {
        content,
        choices: MAIN_MENU_CHOICES,
      };
    },
  },
  {
    id: "help",
    keywords: ["도움", "help", "도움말", "명령어", "commands", "메뉴", "뭐해", "할수있어"],
    action: async (style: BotStyle): Promise<CommandResult> => {
      const helpText = `${getMessage(style, "helpTitle")}

- **빌드** (build): 프로젝트 빌드 실행
- **테스트** (test): 테스트 실행
- **린트** (lint): 코드 스타일 검사
- **에이전트** (agents): 연결된 에이전트 목록
- **상태** (health): 서버 상태 확인
- **메뉴** (menu): 메인 메뉴 보기`;
      return {
        content: helpText,
        choices: MAIN_MENU_CHOICES,
      };
    },
  },
  {
    id: "menu",
    keywords: ["메뉴", "menu", "시작", "start", "홈", "home"],
    action: async (style: BotStyle): Promise<CommandResult> => {
      return {
        content: getMessage(style, "helpTitle"),
        choices: MAIN_MENU_CHOICES,
      };
    },
  },
];

// Truncate long output
function truncateOutput(output: string, maxLength: number = 2000): string {
  if (output.length <= maxLength) {
    return output;
  }
  return output.substring(0, maxLength) + "\n... (출력이 잘렸습니다)";
}

// Find matching command from input
function findCommand(input: string): Command | null {
  const normalizedInput = input.toLowerCase().trim();

  for (const command of commands) {
    for (const keyword of command.keywords) {
      if (normalizedInput.includes(keyword.toLowerCase())) {
        return command;
      }
    }
  }

  return null;
}

// Agent info interface for formatting (compatible with @relaya/shared AgentInfo)
interface AgentInfo {
  agentId: string;
  status: string;
  capabilities: string[];
  connectedAt?: string;
  currentJobId?: string;
}

// Format agents list
function formatAgentsList(agents: AgentInfo[], style: BotStyle): string {
  if (agents.length === 0) {
    return getMessage(style, "agentsNone");
  }

  let result = `${getMessage(style, "agentsList")}\n\n`;
  for (const agent of agents) {
    const statusEmoji = agent.status === "online" ? "🟢" : agent.status === "busy" ? "🟡" : "🔴";
    result += `${statusEmoji} **${agent.agentId}**\n`;
    result += `   상태: ${agent.status}\n`;
    result += `   기능: ${agent.capabilities.join(", ") || "없음"}\n`;
    if (agent.connectedAt) {
      result += `   연결: ${new Date(agent.connectedAt).toLocaleString("ko-KR")}\n\n`;
    } else {
      result += `\n`;
    }
  }
  return result.trim();
}

// Main command handler function
export async function handleCommand(
  input: string,
  botStyle: BotStyle = "friendly",
  options?: {
    agents?: AgentInfo[];
  }
): Promise<CommandResult> {
  const command = findCommand(input);

  if (!command) {
    return {
      content: getMessage(botStyle, "unknownCommand"),
      choices: MAIN_MENU_CHOICES,
    };
  }

  // Special handling for agents command
  if (command.id === "agents" && options?.agents) {
    return {
      content: formatAgentsList(options.agents, botStyle),
      choices: MAIN_MENU_CHOICES,
    };
  }

  return command.action(botStyle);
}

// Get command by ID directly
export async function executeCommand(
  commandId: CommandId,
  botStyle: BotStyle = "friendly",
  options?: {
    agents?: AgentInfo[];
  }
): Promise<CommandResult> {
  const command = commands.find((c) => c.id === commandId);

  if (!command) {
    return {
      content: getMessage(botStyle, "unknownCommand"),
      choices: MAIN_MENU_CHOICES,
    };
  }

  // Special handling for agents command
  if (command.id === "agents" && options?.agents) {
    return {
      content: formatAgentsList(options.agents, botStyle),
      choices: MAIN_MENU_CHOICES,
    };
  }

  return command.action(botStyle);
}

// Export types and utilities
export { MAIN_MENU_CHOICES, getMessage, findCommand };
