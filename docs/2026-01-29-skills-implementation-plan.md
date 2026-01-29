# Claude Code Skills 통합 구현 계획

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 에이전트가 워크스페이스의 Claude Code Skills를 자동 발견하고 ClaudeCodeRunner에 컨텍스트로 주입

**Architecture:** SkillsLoader → ClaudeCodeRunner 통합, chokidar 파일 감시

**Tech Stack:** TypeScript, chokidar, gray-matter (frontmatter 파싱)

---

## 📊 구현 단계 요약

| Phase | Task | 설명 |
|-------|------|------|
| 1 | 1-3 | 타입 정의 및 기본 SkillsLoader 구조 |
| 1 | 4-6 | 디렉토리 스캔 및 파일 로드 |
| 1 | 7-9 | ClaudeCodeRunner 통합 |
| 2 | 10-12 | chokidar 파일 감시 |
| 2 | 13-14 | 플러그인 Skills 지원 |
| 3 | 15-16 | 테스트 및 최종 검증 |

---

## Task 1: 의존성 설치 🔴

**Files:**
- Modify: `apps/agent/package.json`

**Step 1: chokidar와 gray-matter 설치**

```bash
pnpm --filter agent add chokidar gray-matter
pnpm --filter agent add -D @types/chokidar
```

**Step 2: 설치 확인**

Run: `pnpm --filter agent list chokidar gray-matter`
Expected: 패키지 목록에 chokidar, gray-matter 표시

**Step 3: Commit**

```bash
git add apps/agent/package.json pnpm-lock.yaml
git commit -m "chore(agent): add chokidar and gray-matter dependencies"
```

**Checkpoint:** `pnpm --filter agent build` 성공

---

## Task 2: 타입 정의 🔴

**Files:**
- Create: `apps/agent/src/skills/types.ts`

**Step 1: 타입 파일 생성**

```typescript
// apps/agent/src/skills/types.ts

export type SkillSourceType = 'workspace' | 'global' | 'plugin'

export interface SkillSource {
  type: SkillSourceType
  path: string
  pluginName?: string  // plugin 타입일 경우
}

export interface SkillFrontmatter {
  description?: string
  triggers?: string[]
  priority?: number
}

export interface LoadedSkill {
  /** 스킬 이름 (파일명에서 확장자 제외) */
  name: string
  /** 로드된 소스 정보 */
  source: SkillSource
  /** 마크다운 전체 내용 (frontmatter 제외) */
  content: string
  /** 파싱된 frontmatter */
  frontmatter?: SkillFrontmatter
  /** 원본 파일 경로 */
  filePath: string
  /** 로드된 시간 */
  loadedAt: Date
}

export interface SkillsConfig {
  enabled: boolean
  watchEnabled: boolean
  sources: {
    workspace: boolean
    global: boolean
    plugins: boolean
  }
}

export const DEFAULT_SKILLS_CONFIG: SkillsConfig = {
  enabled: true,
  watchEnabled: true,
  sources: {
    workspace: true,
    global: true,
    plugins: true,
  },
}
```

**Step 2: 타입 export 확인**

Run: `pnpm --filter agent build`
Expected: 빌드 성공, 타입 에러 없음

**Step 3: Commit**

```bash
git add apps/agent/src/skills/
git commit -m "feat(agent): add skills type definitions"
```

**Checkpoint:** TypeScript 컴파일 성공

---

## Task 3: SkillsLoader 기본 구조 🔴

**Files:**
- Create: `apps/agent/src/skills/skills-loader.ts`

**Step 1: 기본 클래스 구조 생성**

```typescript
// apps/agent/src/skills/skills-loader.ts
import * as fs from 'node:fs'
import * as path from 'node:path'
import * as os from 'node:os'
import matter from 'gray-matter'
import type {
  LoadedSkill,
  SkillSource,
  SkillSourceType,
  SkillsConfig,
  DEFAULT_SKILLS_CONFIG,
} from './types.js'

export class SkillsLoader {
  private skills: Map<string, LoadedSkill> = new Map()
  private config: SkillsConfig
  private workspaceRoot: string

  constructor(workspaceRoot: string, config: Partial<SkillsConfig> = {}) {
    this.workspaceRoot = workspaceRoot
    this.config = { ...DEFAULT_SKILLS_CONFIG, ...config }
  }

  /**
   * 모든 소스에서 Skills 스캔
   */
  async scanAll(): Promise<void> {
    if (!this.config.enabled) return

    const sources = this.collectSources()

    for (const source of sources) {
      await this.scanDirectory(source)
    }

    console.log(`[SkillsLoader] Loaded ${this.skills.size} skills`)
  }

  /**
   * 스캔할 소스 디렉토리 목록 수집
   */
  private collectSources(): SkillSource[] {
    const sources: SkillSource[] = []

    // 워크스페이스 skills
    if (this.config.sources.workspace) {
      sources.push({
        type: 'workspace',
        path: path.join(this.workspaceRoot, '.claude', 'skills'),
      })
    }

    // 글로벌 skills
    if (this.config.sources.global) {
      sources.push({
        type: 'global',
        path: path.join(os.homedir(), '.claude', 'skills'),
      })
    }

    // 플러그인 skills는 Task 13에서 구현

    return sources
  }

  /**
   * 단일 디렉토리 스캔
   */
  private async scanDirectory(source: SkillSource): Promise<void> {
    if (!fs.existsSync(source.path)) {
      return
    }

    const files = fs.readdirSync(source.path)

    for (const file of files) {
      if (!file.endsWith('.md')) continue

      const filePath = path.join(source.path, file)
      await this.loadSkillFile(filePath, source)
    }
  }

  /**
   * 단일 Skill 파일 로드
   */
  private async loadSkillFile(filePath: string, source: SkillSource): Promise<void> {
    try {
      const fileContent = fs.readFileSync(filePath, 'utf-8')
      const { data: frontmatter, content } = matter(fileContent)

      const name = path.basename(filePath, '.md')

      // 우선순위에 따라 기존 스킬 덮어쓰기 여부 결정
      const existing = this.skills.get(name)
      if (existing && this.shouldSkip(existing.source.type, source.type)) {
        return
      }

      const skill: LoadedSkill = {
        name,
        source,
        content: content.trim(),
        frontmatter: frontmatter as LoadedSkill['frontmatter'],
        filePath,
        loadedAt: new Date(),
      }

      this.skills.set(name, skill)
    } catch (error) {
      console.error(`[SkillsLoader] Failed to load ${filePath}:`, error)
    }
  }

  /**
   * 우선순위 비교: workspace > plugin > global
   */
  private shouldSkip(existingType: SkillSourceType, newType: SkillSourceType): boolean {
    const priority: Record<SkillSourceType, number> = {
      workspace: 3,
      plugin: 2,
      global: 1,
    }
    return priority[existingType] >= priority[newType]
  }

  /**
   * 모든 로드된 Skills 목록
   */
  listSkills(): LoadedSkill[] {
    return Array.from(this.skills.values())
  }

  /**
   * 이름으로 Skill 조회
   */
  getSkill(name: string): LoadedSkill | undefined {
    return this.skills.get(name)
  }

  /**
   * 로드된 Skills 개수
   */
  get size(): number {
    return this.skills.size
  }
}
```

**Step 2: 빌드 확인**

Run: `pnpm --filter agent build`
Expected: 빌드 성공

**Step 3: Commit**

```bash
git add apps/agent/src/skills/
git commit -m "feat(agent): add basic SkillsLoader class"
```

**Checkpoint:** 빌드 성공

---

## Task 4: 키워드 검색 기능 🔴

**Files:**
- Modify: `apps/agent/src/skills/skills-loader.ts`

**Step 1: findByKeyword 메서드 추가**

```typescript
// apps/agent/src/skills/skills-loader.ts에 추가

// 클래스 상단에 STOP_WORDS 상수 추가
const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
  'would', 'could', 'should', 'may', 'might', 'must', 'shall',
  'can', 'need', 'dare', 'ought', 'used', 'to', 'of', 'in',
  'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into',
  'through', 'during', 'before', 'after', 'above', 'below',
  'between', 'under', 'again', 'further', 'then', 'once',
  'here', 'there', 'when', 'where', 'why', 'how', 'all',
  'each', 'few', 'more', 'most', 'other', 'some', 'such',
  'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than',
  'too', 'very', 'just', 'and', 'but', 'if', 'or', 'because',
  'until', 'while', 'this', 'that', 'these', 'those',
  // 한국어 불용어
  '이', '그', '저', '것', '수', '등', '들', '및', '에', '의',
  '를', '을', '은', '는', '가', '와', '과', '도', '로', '으로',
])

// SkillsLoader 클래스에 메서드 추가
/**
 * 키워드로 관련 Skills 검색
 */
findByKeyword(keywords: string | string[]): LoadedSkill[] {
  const keywordList = Array.isArray(keywords) ? keywords : this.extractKeywords(keywords)
  const lowerKeywords = keywordList.map(k => k.toLowerCase())

  if (lowerKeywords.length === 0) {
    return []
  }

  const results: LoadedSkill[] = []

  for (const skill of this.skills.values()) {
    const triggers = skill.frontmatter?.triggers || []
    const searchableText = [
      skill.name,
      skill.frontmatter?.description || '',
      ...triggers,
    ].join(' ').toLowerCase()

    const matchCount = lowerKeywords.filter(kw => searchableText.includes(kw)).length
    if (matchCount > 0) {
      results.push(skill)
    }
  }

  // 우선순위로 정렬 (높은 것 먼저)
  return results.sort((a, b) =>
    (b.frontmatter?.priority || 0) - (a.frontmatter?.priority || 0)
  )
}

/**
 * 프롬프트에서 키워드 추출
 */
extractKeywords(prompt: string): string[] {
  return prompt
    .toLowerCase()
    .replace(/[^\w\s가-힣]/g, ' ')  // 특수문자 제거
    .split(/\s+/)
    .filter(word => word.length >= 2)
    .filter(word => !STOP_WORDS.has(word))
    .slice(0, 20)  // 최대 20개 키워드
}
```

**Step 2: 빌드 확인**

Run: `pnpm --filter agent build`
Expected: 빌드 성공

**Step 3: Commit**

```bash
git add apps/agent/src/skills/
git commit -m "feat(agent): add keyword search to SkillsLoader"
```

**Checkpoint:** 빌드 성공

---

## Task 5: Skills 모듈 export 🔴

**Files:**
- Create: `apps/agent/src/skills/index.ts`

**Step 1: index.ts 생성**

```typescript
// apps/agent/src/skills/index.ts
export { SkillsLoader } from './skills-loader.js'
export type {
  LoadedSkill,
  SkillSource,
  SkillSourceType,
  SkillFrontmatter,
  SkillsConfig,
} from './types.js'
export { DEFAULT_SKILLS_CONFIG } from './types.js'
```

**Step 2: 빌드 확인**

Run: `pnpm --filter agent build`
Expected: 빌드 성공

**Step 3: Commit**

```bash
git add apps/agent/src/skills/
git commit -m "feat(agent): export skills module"
```

**Checkpoint:** 빌드 성공

---

## 🔄 Git Commit Point #1

```bash
git push origin master
```

---

## Task 6: ClaudeCodeRunner에 SkillsLoader 통합 🔴

**Files:**
- Modify: `apps/agent/src/runner/claude-code-runner.ts`

**Step 1: import 및 constructor 수정**

```typescript
// apps/agent/src/runner/claude-code-runner.ts 상단에 추가
import type { SkillsLoader, LoadedSkill } from '../skills/index.js'

// constructor 수정
export class ClaudeCodeRunner {
  private skillsLoader?: SkillsLoader

  constructor(skillsLoader?: SkillsLoader) {
    this.skillsLoader = skillsLoader
  }
```

**Step 2: buildSkillsContext 메서드 추가**

```typescript
// ClaudeCodeRunner 클래스에 추가

/**
 * Skills 컨텍스트 문자열 생성
 */
private buildSkillsContext(skills: LoadedSkill[]): string {
  if (skills.length === 0) return ''

  const skillsText = skills.map(s => {
    const header = `### ${s.name}`
    const desc = s.frontmatter?.description ? `\n${s.frontmatter.description}` : ''
    return `${header}${desc}\n\n${s.content}`
  }).join('\n\n---\n\n')

  return `## Relevant Skills & Guidelines

The following skills and guidelines are available for this project. Use them to ensure code follows project conventions:

${skillsText}`
}
```

**Step 3: run 메서드에서 Skills 컨텍스트 사용**

```typescript
// run 메서드 시작 부분에 추가 (try 블록 내부, 첫 부분)

// Skills 컨텍스트 준비
let skillsContext = ''
if (this.skillsLoader) {
  const keywords = this.skillsLoader.extractKeywords(job.prompt)
  const relevantSkills = this.skillsLoader.findByKeyword(keywords)

  if (relevantSkills.length > 0) {
    skillsContext = this.buildSkillsContext(relevantSkills)
    onProgress?.({
      type: 'status',
      message: `Found ${relevantSkills.length} relevant skill(s): ${relevantSkills.map(s => s.name).join(', ')}`,
    })
  }
}

// 시스템 프롬프트에 Skills 컨텍스트 추가
const systemPromptWithSkills = skillsContext
  ? `${skillsContext}\n\n---\n\nNow proceed with the task:`
  : undefined
```

**Step 4: 빌드 확인**

Run: `pnpm --filter agent build`
Expected: 빌드 성공

**Step 5: Commit**

```bash
git add apps/agent/src/runner/
git commit -m "feat(agent): integrate SkillsLoader with ClaudeCodeRunner"
```

**Checkpoint:** 빌드 성공

---

## Task 7: RelayClient에 SkillsLoader 초기화 🔴

**Files:**
- Modify: `apps/agent/src/client/relay-client.ts`

**Step 1: import 및 초기화 추가**

```typescript
// apps/agent/src/client/relay-client.ts 상단에 추가
import { SkillsLoader } from '../skills/index.js'

// RelayClient 클래스에 속성 추가
private skillsLoader: SkillsLoader

// constructor에서 초기화 (기존 초기화 코드 이후)
this.skillsLoader = new SkillsLoader(this.options.workspaceRoot)

// connect 메서드 또는 초기화 로직에서 스캔 실행
await this.skillsLoader.scanAll()
console.log(`[RelayClient] Loaded ${this.skillsLoader.size} skills`)
```

**Step 2: ClaudeCodeRunner 생성 시 SkillsLoader 전달**

```typescript
// ClaudeCodeRunner 인스턴스 생성 부분 수정
this.claudeCodeRunner = new ClaudeCodeRunner(this.skillsLoader)
```

**Step 3: 빌드 확인**

Run: `pnpm --filter agent build`
Expected: 빌드 성공

**Step 4: Commit**

```bash
git add apps/agent/src/client/
git commit -m "feat(agent): initialize SkillsLoader in RelayClient"
```

**Checkpoint:** 빌드 성공

---

## 🔄 Git Commit Point #2

```bash
git push origin master
```

---

## Task 8: 파일 감시 기능 추가 🟡

**Files:**
- Modify: `apps/agent/src/skills/skills-loader.ts`

**Step 1: chokidar import 및 watcher 속성 추가**

```typescript
// apps/agent/src/skills/skills-loader.ts 상단에 추가
import chokidar, { type FSWatcher } from 'chokidar'

// 클래스에 속성 추가
private watcher: FSWatcher | null = null
private onChangeCallbacks: Array<(skill: LoadedSkill) => void> = []
```

**Step 2: startWatching 메서드 추가**

```typescript
/**
 * 파일 감시 시작 (이벤트 기반 + debounce)
 */
startWatching(): void {
  if (!this.config.watchEnabled || this.watcher) return

  const watchPaths = this.collectSources()
    .map(s => path.join(s.path, '*.md'))
    .filter(p => fs.existsSync(path.dirname(p)))

  if (watchPaths.length === 0) {
    console.log('[SkillsLoader] No skill directories to watch')
    return
  }

  this.watcher = chokidar.watch(watchPaths, {
    persistent: true,
    ignoreInitial: true,
    awaitWriteFinish: {
      stabilityThreshold: 1000,
      pollInterval: 100,
    },
  })

  this.watcher
    .on('add', (filePath) => this.handleFileChange(filePath, 'add'))
    .on('change', (filePath) => this.handleFileChange(filePath, 'change'))
    .on('unlink', (filePath) => this.handleFileRemove(filePath))

  console.log(`[SkillsLoader] Watching ${watchPaths.length} skill directories`)
}

/**
 * 파일 변경 처리
 */
private async handleFileChange(filePath: string, event: 'add' | 'change'): Promise<void> {
  const source = this.findSourceForPath(filePath)
  if (!source) return

  await this.loadSkillFile(filePath, source)
  const skill = this.skills.get(path.basename(filePath, '.md'))

  if (skill) {
    console.log(`[SkillsLoader] Skill ${event}: ${skill.name}`)
    this.onChangeCallbacks.forEach(cb => cb(skill))
  }
}

/**
 * 파일 삭제 처리
 */
private handleFileRemove(filePath: string): void {
  const name = path.basename(filePath, '.md')
  if (this.skills.has(name)) {
    this.skills.delete(name)
    console.log(`[SkillsLoader] Skill removed: ${name}`)
  }
}

/**
 * 파일 경로에 해당하는 소스 찾기
 */
private findSourceForPath(filePath: string): SkillSource | undefined {
  return this.collectSources().find(s => filePath.startsWith(s.path))
}

/**
 * 파일 감시 중지
 */
stopWatching(): void {
  this.watcher?.close()
  this.watcher = null
}

/**
 * 스킬 변경 이벤트 구독
 */
onSkillChanged(callback: (skill: LoadedSkill) => void): void {
  this.onChangeCallbacks.push(callback)
}
```

**Step 3: RelayClient에서 감시 시작**

```typescript
// apps/agent/src/client/relay-client.ts의 connect 또는 초기화 로직에 추가
this.skillsLoader.startWatching()

// disconnect 또는 정리 로직에 추가
this.skillsLoader.stopWatching()
```

**Step 4: 빌드 확인**

Run: `pnpm --filter agent build`
Expected: 빌드 성공

**Step 5: Commit**

```bash
git add apps/agent/src/skills/ apps/agent/src/client/
git commit -m "feat(agent): add file watching to SkillsLoader"
```

**Checkpoint:** 빌드 성공

---

## Task 9: 플러그인 Skills 지원 🟡

**Files:**
- Modify: `apps/agent/src/skills/skills-loader.ts`

**Step 1: collectSources에 플러그인 스캔 추가**

```typescript
// collectSources 메서드 수정 (플러그인 부분 추가)

// 플러그인 skills
if (this.config.sources.plugins) {
  const pluginsDir = path.join(this.workspaceRoot, '.claude', 'plugins')

  if (fs.existsSync(pluginsDir)) {
    try {
      const plugins = fs.readdirSync(pluginsDir, { withFileTypes: true })

      for (const plugin of plugins) {
        if (plugin.isDirectory()) {
          const skillsPath = path.join(pluginsDir, plugin.name, 'skills')
          if (fs.existsSync(skillsPath)) {
            sources.push({
              type: 'plugin',
              path: skillsPath,
              pluginName: plugin.name,
            })
          }
        }
      }
    } catch (error) {
      console.warn('[SkillsLoader] Failed to scan plugins directory:', error)
    }
  }
}
```

**Step 2: 빌드 확인**

Run: `pnpm --filter agent build`
Expected: 빌드 성공

**Step 3: Commit**

```bash
git add apps/agent/src/skills/
git commit -m "feat(agent): add plugin skills support"
```

**Checkpoint:** 빌드 성공

---

## 🔄 Git Commit Point #3

```bash
git push origin master
```

---

## Task 10: 단위 테스트 작성 🟢

**Files:**
- Create: `apps/agent/tests/skills-loader.test.ts`

**Step 1: 테스트 파일 생성**

```typescript
// apps/agent/tests/skills-loader.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import * as fs from 'node:fs'
import * as path from 'node:path'
import * as os from 'node:os'
import { SkillsLoader } from '../src/skills/skills-loader.js'

describe('SkillsLoader', () => {
  let tempDir: string
  let loader: SkillsLoader

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'skills-test-'))

    // 테스트용 skills 디렉토리 생성
    const skillsDir = path.join(tempDir, '.claude', 'skills')
    fs.mkdirSync(skillsDir, { recursive: true })

    // 테스트 skill 파일 생성
    fs.writeFileSync(path.join(skillsDir, 'react-guide.md'), `---
description: React 컴포넌트 가이드
triggers:
  - react
  - component
priority: 10
---

# React Guide

Use functional components.
`)

    loader = new SkillsLoader(tempDir, {
      sources: { workspace: true, global: false, plugins: false }
    })
  })

  afterEach(() => {
    loader.stopWatching()
    fs.rmSync(tempDir, { recursive: true, force: true })
  })

  it('should scan and load skills from workspace', async () => {
    await loader.scanAll()
    expect(loader.size).toBe(1)
  })

  it('should find skills by keyword', async () => {
    await loader.scanAll()
    const results = loader.findByKeyword(['react'])
    expect(results.length).toBe(1)
    expect(results[0].name).toBe('react-guide')
  })

  it('should extract keywords from prompt', () => {
    const keywords = loader.extractKeywords('Create a React component for user login')
    expect(keywords).toContain('create')
    expect(keywords).toContain('react')
    expect(keywords).toContain('component')
    expect(keywords).toContain('user')
    expect(keywords).toContain('login')
  })

  it('should parse frontmatter correctly', async () => {
    await loader.scanAll()
    const skill = loader.getSkill('react-guide')
    expect(skill?.frontmatter?.description).toBe('React 컴포넌트 가이드')
    expect(skill?.frontmatter?.triggers).toContain('react')
    expect(skill?.frontmatter?.priority).toBe(10)
  })
})
```

**Step 2: 테스트 실행**

Run: `pnpm --filter agent test`
Expected: 4 tests PASS

**Step 3: Commit**

```bash
git add apps/agent/tests/
git commit -m "test(agent): add SkillsLoader unit tests"
```

**Checkpoint:** 모든 테스트 통과

---

## Task 11: 통합 테스트 및 검증 🟢

**Step 1: 에이전트 실행 테스트**

```bash
# 터미널 1: Relay 서버 시작
pnpm --filter relay dev

# 터미널 2: 에이전트 시작 (skills 로드 확인)
pnpm --filter agent dev
```

Expected: `[SkillsLoader] Loaded X skills` 메시지 출력

**Step 2: 테스트 skill 파일 생성**

```bash
mkdir -p apps/agent/.claude/skills
cat > apps/agent/.claude/skills/test-skill.md << 'EOF'
---
description: 테스트용 스킬
triggers:
  - test
  - hello
---

# Test Skill

This is a test skill for verification.
EOF
```

**Step 3: 에이전트 재시작 후 확인**

Expected: `[SkillsLoader] Loaded 1 skills` 메시지

**Step 4: Commit**

```bash
git add apps/agent/.claude/
git commit -m "test(agent): add test skill file"
```

**Checkpoint:** 에이전트 시작 시 skills 로드 성공

---

## 🔄 Git Commit Point #4 (최종)

```bash
git add -A
git commit -m "feat(agent): complete Skills integration

- Add SkillsLoader with multi-source support
- Integrate with ClaudeCodeRunner
- Add file watching with chokidar
- Add unit tests

Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>"

git push origin master
```

---

## 📋 검증 체크리스트

### 기능 테스트
- [ ] 워크스페이스 skills 로드
- [ ] 글로벌 skills 로드 (있는 경우)
- [ ] 플러그인 skills 로드 (있는 경우)
- [ ] 키워드 검색 동작
- [ ] frontmatter 파싱
- [ ] 파일 변경 시 자동 리로드

### 빌드 테스트
- [ ] `pnpm --filter agent build` 성공
- [ ] `pnpm --filter agent test` 성공

### 통합 테스트
- [ ] 에이전트 시작 시 skills 로드
- [ ] ClaudeCodeRunner에서 skills 컨텍스트 주입

---

## Critical Files Summary

| 파일 | 변경 | 우선순위 |
|------|------|----------|
| apps/agent/src/skills/types.ts | 새 파일 | 🔴 |
| apps/agent/src/skills/skills-loader.ts | 새 파일 | 🔴 |
| apps/agent/src/skills/index.ts | 새 파일 | 🔴 |
| apps/agent/src/runner/claude-code-runner.ts | 수정 | 🔴 |
| apps/agent/src/client/relay-client.ts | 수정 | 🔴 |
| apps/agent/tests/skills-loader.test.ts | 새 파일 | 🟢 |
| apps/agent/package.json | 수정 | 🔴 |

---

## 완료 조건

1. ✅ 의존성 설치 (chokidar, gray-matter)
2. ✅ 타입 정의
3. ✅ SkillsLoader 기본 구현
4. ✅ 키워드 검색 기능
5. ✅ ClaudeCodeRunner 통합
6. ✅ RelayClient 초기화
7. ✅ 파일 감시 기능
8. ✅ 플러그인 skills 지원
9. ✅ 단위 테스트
10. ✅ 통합 테스트 및 검증
