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
} from './types.js'
import { DEFAULT_SKILLS_CONFIG } from './types.js'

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

    // 플러그인 skills는 Task 9에서 구현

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
