// apps/agent/src/skills/skills-loader.ts
import * as fs from 'node:fs'
import * as path from 'node:path'
import * as os from 'node:os'
import matter from 'gray-matter'
import chokidar, { type FSWatcher } from 'chokidar'
import type {
  LoadedSkill,
  SkillSource,
  SkillSourceType,
  SkillsConfig,
} from './types.js'
import { DEFAULT_SKILLS_CONFIG } from './types.js'

// 검색에서 제외할 불용어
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

export class SkillsLoader {
  private skills: Map<string, LoadedSkill> = new Map()
  private config: SkillsConfig
  private workspaceRoot: string
  private watcher: FSWatcher | null = null
  private onChangeCallbacks: Array<(skill: LoadedSkill) => void> = []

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
    const countBySource: Record<string, number> = {}

    console.log(`[SkillsLoader] Scanning skill directories:`)

    for (const source of sources) {
      const sourceLabel = source.type === 'plugin'
        ? `plugin:${source.pluginName}`
        : source.type

      const exists = await this.existsDirectory(source.path)
      if (!exists) {
        console.log(`  ${sourceLabel}: (not found) ${source.path}`)
        continue
      }

      const beforeCount = this.skills.size
      await this.scanDirectory(source)
      const loadedCount = this.skills.size - beforeCount

      countBySource[sourceLabel] = (countBySource[sourceLabel] || 0) + loadedCount
      console.log(`  ${sourceLabel}: ${loadedCount} skills - ${source.path}`)
    }

    // 소스별 요약 로그
    const summary = Object.entries(countBySource)
      .filter(([, count]) => count > 0)
      .map(([source, count]) => `${source}(${count})`)
      .join(', ')

    console.log(`[SkillsLoader] Total: ${this.skills.size} skills ${summary ? `[${summary}]` : ''}`)
  }

  /**
   * 디렉토리 존재 여부 확인
   */
  private async existsDirectory(dirPath: string): Promise<boolean> {
    try {
      const stat = fs.statSync(dirPath)
      return stat.isDirectory()
    } catch {
      return false
    }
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

    return sources
  }

  /**
   * 단일 디렉토리 스캔
   * - .md 파일: 바로 로드
   * - 폴더: SKILL.md 또는 <folder-name>.md 찾아서 로드
   */
  private async scanDirectory(source: SkillSource): Promise<void> {
    if (!fs.existsSync(source.path)) {
      return
    }

    const entries = fs.readdirSync(source.path, { withFileTypes: true })

    for (const entry of entries) {
      const entryPath = path.join(source.path, entry.name)

      if (entry.isFile() && entry.name.endsWith('.md')) {
        // 직접 .md 파일
        await this.loadSkillFile(entryPath, source)
      } else if (entry.isDirectory()) {
        // 폴더 내 스킬 파일 찾기 (SKILL.md 또는 <folder>.md)
        const skillMdPath = path.join(entryPath, 'SKILL.md')
        const namedMdPath = path.join(entryPath, `${entry.name}.md`)
        const indexMdPath = path.join(entryPath, 'index.md')

        if (fs.existsSync(skillMdPath)) {
          await this.loadSkillFile(skillMdPath, source, entry.name)
        } else if (fs.existsSync(namedMdPath)) {
          await this.loadSkillFile(namedMdPath, source, entry.name)
        } else if (fs.existsSync(indexMdPath)) {
          await this.loadSkillFile(indexMdPath, source, entry.name)
        }
      }
    }
  }

  /**
   * 단일 Skill 파일 로드
   * @param skillName 폴더 기반 스킬의 경우 폴더명을 스킬 이름으로 사용
   */
  private async loadSkillFile(filePath: string, source: SkillSource, skillName?: string): Promise<void> {
    try {
      const fileContent = fs.readFileSync(filePath, 'utf-8')
      const { data: frontmatter, content } = matter(fileContent)

      const name = skillName || path.basename(filePath, '.md')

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
}
