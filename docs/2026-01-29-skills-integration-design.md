# Claude Code Skills 통합 설계

**작성일:** 2026-01-29
**상태:** Draft
**작성자:** Claude + User 브레인스토밍

---

## 1. 개요

### 목표
에이전트가 실행 중인 워크스페이스의 Claude Code Skills를 자동으로 발견하고, 챗봇 명령 처리 시 해당 Skills를 컨텍스트로 활용하여 더 정확하고 프로젝트에 맞는 코드를 생성하도록 함.

### 범위
- 프로젝트별 커스텀 명령어 (빌드, 배포, 테스트 자동화)
- 도메인 전문 지식 (Unity, React, Next.js 등 기술 스택 가이드라인)
- 워크플로우 자동화 (코드 리뷰, 커밋, PR 생성)

---

## 2. 아키텍처

### 2.1 전체 흐름

```
┌─────────────────────────────────────────────────────────────┐
│                        Agent 시작                            │
├─────────────────────────────────────────────────────────────┤
│  1. SkillsLoader 초기화                                      │
│     ├── ~/.claude/skills/ 스캔 (글로벌)                     │
│     ├── {workspace}/.claude/skills/ 스캔 (프로젝트)         │
│     └── {workspace}/.claude/plugins/*/skills/ 스캔 (플러그인)│
│                                                              │
│  2. chokidar 파일 감시 시작                                  │
│     ├── 이벤트 기반 (add, change, unlink)                   │
│     └── 1초 debounce로 중복 방지                            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   챗봇 명령 수신 시                           │
├─────────────────────────────────────────────────────────────┤
│  1. 프롬프트에서 키워드 추출                                 │
│  2. SkillsLoader.findByKeyword() → 관련 Skills 검색         │
│  3. ClaudeCodeRunner에 Skills 컨텍스트 주입                 │
│  4. Claude Agent SDK 호출 → 코드 생성                       │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 Skills 로드 우선순위

동일 이름의 skill이 여러 소스에 존재할 경우:

1. **워크스페이스** (`{workspace}/.claude/skills/`) - 최우선
2. **플러그인** (`{workspace}/.claude/plugins/*/skills/`)
3. **글로벌** (`~/.claude/skills/`) - fallback

### 2.3 컴포넌트 설계

#### SkillsLoader

```typescript
// apps/agent/src/skills/skills-loader.ts

interface SkillSource {
  type: 'workspace' | 'global' | 'plugin'
  path: string
}

interface LoadedSkill {
  name: string           // 스킬 이름 (파일명에서 추출)
  source: SkillSource    // 로드된 소스 정보
  content: string        // 마크다운 전체 내용
  frontmatter?: {        // YAML 프론트매터 (선택)
    description?: string
    triggers?: string[]  // 트리거 키워드
    priority?: number    // 우선순위 (기본: 0)
  }
}

class SkillsLoader {
  private skills: Map<string, LoadedSkill> = new Map()
  private watcher: FSWatcher | null = null
  private onChangeCallbacks: Array<(skill: LoadedSkill) => void> = []

  /**
   * 모든 소스에서 Skills 스캔
   */
  async scanAll(workspaceRoot: string): Promise<void> {
    const sources = [
      { type: 'workspace', path: path.join(workspaceRoot, '.claude/skills') },
      { type: 'global', path: path.join(os.homedir(), '.claude/skills') },
    ]

    // 플러그인 디렉토리 검색
    const pluginsDir = path.join(workspaceRoot, '.claude/plugins')
    if (fs.existsSync(pluginsDir)) {
      const plugins = fs.readdirSync(pluginsDir, { withFileTypes: true })
      for (const plugin of plugins) {
        if (plugin.isDirectory()) {
          sources.push({
            type: 'plugin',
            path: path.join(pluginsDir, plugin.name, 'skills')
          })
        }
      }
    }

    for (const source of sources) {
      await this.scanDirectory(source)
    }
  }

  /**
   * 파일 감시 시작 (이벤트 기반 + debounce)
   */
  startWatching(workspaceRoot: string): void {
    const watchPaths = [
      path.join(workspaceRoot, '.claude/skills'),
      path.join(workspaceRoot, '.claude/plugins/*/skills'),
      path.join(os.homedir(), '.claude/skills'),
    ]

    this.watcher = chokidar.watch(watchPaths, {
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: {
        stabilityThreshold: 1000,  // 1초 대기
        pollInterval: 100
      }
    })

    const debouncedReload = debounce((filePath: string) => {
      this.reloadSkill(filePath)
    }, 1000)

    this.watcher
      .on('add', debouncedReload)
      .on('change', debouncedReload)
      .on('unlink', (path) => this.removeSkill(path))
  }

  /**
   * 파일 감시 중지
   */
  stopWatching(): void {
    this.watcher?.close()
    this.watcher = null
  }

  /**
   * 모든 로드된 Skills 목록
   */
  listSkills(): LoadedSkill[] {
    return Array.from(this.skills.values())
  }

  /**
   * 키워드로 관련 Skills 검색
   */
  findByKeyword(keywords: string[]): LoadedSkill[] {
    const results: LoadedSkill[] = []
    const lowerKeywords = keywords.map(k => k.toLowerCase())

    for (const skill of this.skills.values()) {
      const triggers = skill.frontmatter?.triggers || []
      const searchableText = [
        skill.name,
        skill.frontmatter?.description || '',
        ...triggers
      ].join(' ').toLowerCase()

      const matches = lowerKeywords.some(kw => searchableText.includes(kw))
      if (matches) {
        results.push(skill)
      }
    }

    // 우선순위로 정렬
    return results.sort((a, b) =>
      (b.frontmatter?.priority || 0) - (a.frontmatter?.priority || 0)
    )
  }

  /**
   * 스킬 변경 이벤트 구독
   */
  onSkillChanged(callback: (skill: LoadedSkill) => void): void {
    this.onChangeCallbacks.push(callback)
  }
}
```

#### ClaudeCodeRunner 수정

```typescript
// apps/agent/src/runner/claude-code-runner.ts

export class ClaudeCodeRunner {
  constructor(private skillsLoader?: SkillsLoader) {}

  async run(
    job: DevJobRequest,
    onProgress?: ProgressCallback
  ): Promise<DevJobResult> {
    // 1. 프롬프트에서 키워드 추출 (간단한 토큰화)
    const keywords = this.extractKeywords(job.prompt)

    // 2. 관련 Skills 검색
    const relevantSkills = this.skillsLoader?.findByKeyword(keywords) || []

    // 3. Skills 컨텍스트 생성
    const skillsContext = this.buildSkillsContext(relevantSkills)

    // 4. Claude Agent SDK 호출
    for await (const message of query({
      prompt: job.prompt,
      options: {
        cwd: job.workingDirectory,
        allowedTools: job.permissions.allowedTools,
        permissionMode: "acceptEdits",
        // Skills 컨텍스트를 시스템 프롬프트에 추가
        systemPrompt: skillsContext ? `${skillsContext}\n\n---\n\n` : undefined,
      },
    })) {
      // 기존 메시지 처리 로직...
    }
  }

  private extractKeywords(prompt: string): string[] {
    // 간단한 키워드 추출: 공백으로 분리 후 3자 이상 단어 필터링
    return prompt
      .toLowerCase()
      .split(/\s+/)
      .filter(word => word.length >= 3)
      .filter(word => !STOP_WORDS.includes(word))
  }

  private buildSkillsContext(skills: LoadedSkill[]): string {
    if (skills.length === 0) return ''

    return `## Relevant Skills & Guidelines

The following skills and guidelines are available for this project. Use them to ensure code follows project conventions:

${skills.map(s => `### ${s.name}
${s.frontmatter?.description || ''}

${s.content}
`).join('\n---\n\n')}`
  }
}
```

---

## 3. Skill 파일 형식

### 3.1 기본 구조

```markdown
---
description: React 컴포넌트 개발 가이드라인
triggers:
  - react
  - component
  - tsx
  - jsx
priority: 10
---

# React 컴포넌트 가이드라인

이 프로젝트에서 React 컴포넌트를 작성할 때 따라야 할 규칙들입니다.

## 컴포넌트 구조

- 함수형 컴포넌트만 사용
- Props 인터페이스는 컴포넌트명 + Props (예: ButtonProps)
- CSS 모듈 사용 권장

## 예시

\`\`\`tsx
interface ButtonProps {
  label: string
  onClick: () => void
}

export function Button({ label, onClick }: ButtonProps) {
  return <button onClick={onClick}>{label}</button>
}
\`\`\`
```

### 3.2 Frontmatter 필드

| 필드 | 타입 | 설명 | 필수 |
|------|------|------|------|
| description | string | 스킬 설명 | 선택 |
| triggers | string[] | 트리거 키워드 목록 | 선택 |
| priority | number | 우선순위 (높을수록 먼저) | 선택 (기본: 0) |

---

## 4. 설정

### 4.1 Agent 설정 (agent.config.json)

```json
{
  "agentId": "my-agent",
  "relayUrl": "ws://localhost:3000",
  "workspaceRoot": "/path/to/project",
  "skills": {
    "enabled": true,
    "watchEnabled": true,
    "sources": {
      "workspace": true,
      "global": true,
      "plugins": true
    }
  }
}
```

### 4.2 환경 변수

| 변수 | 설명 | 기본값 |
|------|------|--------|
| SKILLS_ENABLED | Skills 기능 활성화 | true |
| SKILLS_WATCH_ENABLED | 파일 감시 활성화 | true |
| SKILLS_GLOBAL_PATH | 글로벌 Skills 경로 | ~/.claude/skills |

---

## 5. 구현 로드맵

### Phase 1: 기본 구현
- [ ] SkillsLoader 클래스 구현
- [ ] 워크스페이스/글로벌 스캔 기능
- [ ] ClaudeCodeRunner 통합

### Phase 2: 고급 기능
- [ ] 플러그인 Skills 지원
- [ ] 파일 감시 (chokidar)
- [ ] Frontmatter 파싱

### Phase 3: 최적화
- [ ] Skills 캐싱
- [ ] 키워드 매칭 알고리즘 개선
- [ ] 성능 최적화

---

## 6. 보안 고려사항

1. **Skills 파일 검증**: 악성 코드 포함 여부 검사
2. **경로 제한**: 허용된 디렉토리 외부 접근 차단
3. **권한 상속**: 프로젝트 권한 설정을 Skills 실행에도 적용

---

## 7. 관련 문서

- [IMPROVEMENT-REPORT.md](./IMPROVEMENT-REPORT.md) - 프로젝트 개선 리포트
- [FUTURE-IMPROVEMENTS-PLAN.md](./FUTURE-IMPROVEMENTS-PLAN.md) - 향후 개선 계획
