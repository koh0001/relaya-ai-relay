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
