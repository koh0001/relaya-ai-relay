import type { ClassifiedMessage, MessageType } from "@relaya/shared";

// Simple command keywords
const SIMPLE_COMMAND_KEYWORDS: Record<string, string[]> = {
  // 빌드/테스트
  build: ["빌드", "build", "컴파일", "compile", "번들", "bundle"],
  test: ["테스트", "test", "테스팅", "testing", "검증"],
  lint: ["린트", "lint", "검사", "eslint", "코드검사"],
  format: ["포맷", "format", "prettier", "정리"],
  typecheck: ["타입체크", "typecheck", "타입검사", "tsc"],

  // Git (읽기 전용)
  status: ["스테이터스", "status", "변경사항"],
  diff: ["디프", "diff", "차이", "변경내용"],

  // 프로젝트 정보
  files: ["파일목록", "files", "ls", "리스트"],
  tree: ["트리", "tree", "구조", "디렉토리"],
  info: ["정보", "info", "프로젝트정보"],

  // 시스템
  agents: ["에이전트", "agent", "agents", "봇", "bot", "목록"],
  health: ["헬스", "health", "서버상태"],
  help: ["도움", "help", "도움말", "명령어", "commands", "메뉴", "뭐해"],
  menu: ["메뉴", "menu", "시작", "start", "홈", "home"],
};

// Dev request keywords that trigger Claude Code
const DEV_REQUEST_KEYWORDS = [
  // Korean
  "수정",
  "추가",
  "만들어",
  "구현",
  "리팩토링",
  "리팩터링",
  "고쳐",
  "바꿔",
  "변경",
  "작성",
  "생성",
  "삭제",
  "제거",
  "업데이트",
  "개선",
  "최적화",
  "디버그",
  "버그",
  "에러",
  "오류",
  "분석",
  "리뷰",
  "검토",
  "코드",
  "함수",
  "클래스",
  "컴포넌트",
  "API",
  "엔드포인트",
  // English
  "fix",
  "add",
  "create",
  "implement",
  "refactor",
  "change",
  "modify",
  "update",
  "delete",
  "remove",
  "write",
  "generate",
  "improve",
  "optimize",
  "debug",
  "review",
  "analyze",
  "component",
  "function",
  "class",
  "endpoint",
];

/**
 * Classify a user message into one of three categories:
 * - simple_command: Build, test, lint, etc.
 * - dev_request: Claude Code development task
 * - chat: General conversation
 */
const MAX_MESSAGE_LENGTH = 10000; // Prevent excessive input processing

export function classifyMessage(input: string): ClassifiedMessage {
  // Input validation
  if (!input || typeof input !== 'string') {
    return { type: "chat", originalMessage: input ?? "" };
  }

  // Truncate extremely long inputs to prevent performance issues
  const safeInput = input.length > MAX_MESSAGE_LENGTH
    ? input.slice(0, MAX_MESSAGE_LENGTH)
    : input;

  const trimmed = safeInput.trim();
  const lower = trimmed.toLowerCase();

  // 1. Check for explicit slash commands
  if (trimmed.startsWith("/dev ")) {
    return {
      type: "dev_request",
      prompt: trimmed.slice(5).trim(),
      originalMessage: input,
    };
  }

  if (trimmed.startsWith("/build")) {
    return {
      type: "simple_command",
      commandId: "build",
      originalMessage: input,
    };
  }

  if (trimmed.startsWith("/test")) {
    return {
      type: "simple_command",
      commandId: "test",
      originalMessage: input,
    };
  }

  if (trimmed.startsWith("/lint")) {
    return {
      type: "simple_command",
      commandId: "lint",
      originalMessage: input,
    };
  }

  if (trimmed.startsWith("/format")) {
    return {
      type: "simple_command",
      commandId: "format",
      originalMessage: input,
    };
  }

  if (trimmed.startsWith("/typecheck")) {
    return {
      type: "simple_command",
      commandId: "typecheck",
      originalMessage: input,
    };
  }

  if (trimmed.startsWith("/status")) {
    return {
      type: "simple_command",
      commandId: "status",
      originalMessage: input,
    };
  }

  if (trimmed.startsWith("/diff")) {
    return {
      type: "simple_command",
      commandId: "diff",
      originalMessage: input,
    };
  }

  if (trimmed.startsWith("/files")) {
    return {
      type: "simple_command",
      commandId: "files",
      originalMessage: input,
    };
  }

  if (trimmed.startsWith("/tree")) {
    return {
      type: "simple_command",
      commandId: "tree",
      originalMessage: input,
    };
  }

  if (trimmed.startsWith("/info")) {
    return {
      type: "simple_command",
      commandId: "info",
      originalMessage: input,
    };
  }

  if (trimmed.startsWith("/help") || trimmed.startsWith("/menu")) {
    return {
      type: "simple_command",
      commandId: "help",
      originalMessage: input,
    };
  }

  if (trimmed.startsWith("/agents")) {
    return {
      type: "simple_command",
      commandId: "agents",
      originalMessage: input,
    };
  }

  // Skills commands
  if (trimmed === "/skills" || trimmed.startsWith("/skills ")) {
    return {
      type: "simple_command",
      commandId: "skills",
      originalMessage: input,
    };
  }

  // /skill <name> <prompt> - 특정 스킬로 dev_request 실행
  const skillMatch = trimmed.match(/^\/skill\s+(\S+)\s+(.+)$/s);
  if (skillMatch) {
    return {
      type: "dev_request",
      skillName: skillMatch[1],
      prompt: skillMatch[2].trim(),
      originalMessage: input,
    };
  }

  // 2. Check for simple command keywords (exact match priority)
  for (const [commandId, keywords] of Object.entries(SIMPLE_COMMAND_KEYWORDS)) {
    // Check if the message is primarily about this command
    // (e.g., "빌드해줘" should match build, not be confused with dev request)
    for (const keyword of keywords) {
      if (isSimpleCommandMatch(lower, keyword)) {
        return {
          type: "simple_command",
          commandId,
          originalMessage: input,
        };
      }
    }
  }

  // 3. Check for dev request keywords
  const hasDevKeyword = DEV_REQUEST_KEYWORDS.some((keyword) => {
    const keywordLower = keyword.toLowerCase();
    // Check if the keyword is in the message and seems like a dev request
    return lower.includes(keywordLower) && isDevContext(lower, keywordLower);
  });

  if (hasDevKeyword) {
    return {
      type: "dev_request",
      prompt: trimmed,
      originalMessage: input,
    };
  }

  // 4. Default to chat
  return {
    type: "chat",
    originalMessage: input,
  };
}

/**
 * Check if a message is a simple command match
 * e.g., "빌드해줘", "빌드 실행", "build please"
 */
function isSimpleCommandMatch(input: string, keyword: string): boolean {
  const keywordLower = keyword.toLowerCase();

  // Direct keyword match with common suffixes
  const simplePatterns = [
    keywordLower,
    `${keywordLower}해`,
    `${keywordLower}해줘`,
    `${keywordLower} 해줘`,
    `${keywordLower} 실행`,
    `${keywordLower}해주세요`,
    `${keywordLower} please`,
    `${keywordLower} run`,
    `run ${keywordLower}`,
    `${keywordLower} 돌려`,
  ];

  return simplePatterns.some((pattern) => input.includes(pattern));
}

/**
 * Check if the dev keyword is in a development context
 * Avoids false positives like "수정 사항 알려줘" (just asking about changes)
 */
function isDevContext(input: string, keyword: string): boolean {
  // These patterns indicate actual development requests
  const devPatterns = [
    `${keyword}해`,
    `${keyword}해줘`,
    `${keyword}해주세요`,
    `${keyword} 해`,
    `${keyword} 해줘`,
    `${keyword} 해주세요`,
    `${keyword}하고`,
    `${keyword}할`,
    `좀 ${keyword}`,
    `please ${keyword}`,
    `can you ${keyword}`,
    `could you ${keyword}`,
    `${keyword} this`,
    `${keyword} the`,
    `${keyword} a `,
  ];

  // Also check for file/code context
  const codeContext = [
    "파일",
    "함수",
    "코드",
    "클래스",
    "컴포넌트",
    "file",
    "function",
    "code",
    "class",
    "component",
    ".ts",
    ".tsx",
    ".js",
    ".jsx",
    ".py",
    ".go",
  ];

  const hasDevPattern = devPatterns.some((p) => input.includes(p));
  const hasCodeContext = codeContext.some((c) => input.includes(c.toLowerCase()));

  return hasDevPattern || hasCodeContext;
}

/**
 * Get human-readable description of message type
 */
export function getMessageTypeDescription(type: MessageType): string {
  switch (type) {
    case "simple_command":
      return "단순 명령 (빌드/테스트/린트)";
    case "dev_request":
      return "개발 요청 (Claude Code)";
    case "chat":
      return "일반 대화";
    default:
      return "알 수 없음";
  }
}
