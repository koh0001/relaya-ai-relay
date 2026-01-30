import { useState, useEffect } from 'react'
import { relayApi, MasterProject, MasterTeam, AgentWithTeams, CreateProjectInput } from '../api'
import { useAuth } from '../hooks/useAuth'
import type { ProjectSource, PermissionConfig } from '@relaya/shared'
import './ProjectManager.css'

const DEFAULT_COMMANDS = ['build', 'test', 'lint', 'deploy']

export function ProjectManager() {
  const { token } = useAuth()
  const [projects, setProjects] = useState<MasterProject[]>([])
  const [teams, setTeams] = useState<MasterTeam[]>([])
  const [agents, setAgents] = useState<AgentWithTeams[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedProject, setSelectedProject] = useState<MasterProject | null>(null)
  const [saving, setSaving] = useState(false)

  // Form state
  const [formName, setFormName] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formGitUrl, setFormGitUrl] = useState('')
  const [formBranch, setFormBranch] = useState('main')
  const [formTeamId, setFormTeamId] = useState('')
  const [formAgentId, setFormAgentId] = useState('')
  const [formCommands, setFormCommands] = useState<string[]>(['build', 'test', 'lint'])

  const loadData = async () => {
    if (!token) return
    try {
      setLoading(true)
      const [projectsData, teamsData, agentsData] = await Promise.all([
        relayApi.getMasterProjects(token),
        relayApi.getMasterTeams(token),
        relayApi.getMasterAgents(token),
      ])
      setProjects(projectsData)
      setTeams(teamsData)
      setAgents(agentsData)
      setError(null)
    } catch (err) {
      setError('데이터를 불러오는데 실패했습니다')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [token])

  const resetForm = () => {
    setFormName('')
    setFormDescription('')
    setFormGitUrl('')
    setFormBranch('main')
    setFormTeamId('')
    setFormAgentId('')
    setFormCommands(['build', 'test', 'lint'])
  }

  const openCreateModal = () => {
    resetForm()
    setSelectedProject(null)
    setShowCreateModal(true)
  }

  const openEditModal = (project: MasterProject) => {
    setSelectedProject(project)
    setFormName(project.name)
    setFormDescription(project.description || '')
    if (project.source.type === 'git') {
      setFormGitUrl(project.source.url)
      setFormBranch(project.source.branch)
    }
    setFormTeamId(project.teamId || '')
    setFormAgentId(project.agentId || '')
    setFormCommands(project.permissions?.bashCommands || ['build', 'test', 'lint'])
    setShowCreateModal(true)
  }

  const closeModal = () => {
    setShowCreateModal(false)
    setSelectedProject(null)
    resetForm()
  }

  const handleSave = async () => {
    if (!token || !formName.trim() || !formGitUrl.trim()) return

    setSaving(true)
    setError(null)

    try {
      const source: ProjectSource = {
        type: 'git',
        url: formGitUrl,
        branch: formBranch || 'main',
      }

      const permissions: PermissionConfig = {
        allowedTools: ['Read', 'Edit', 'Write'],
        bashCommands: formCommands,
      }

      if (selectedProject) {
        // Update existing project
        await relayApi.updateMasterProject(token, selectedProject.id, {
          name: formName,
          description: formDescription || undefined,
          teamId: formTeamId || undefined,
          agentId: formAgentId || undefined,
          source,
          permissions,
        })
      } else {
        // Create new project
        const data: CreateProjectInput = {
          name: formName,
          description: formDescription || undefined,
          teamId: formTeamId || undefined,
          agentId: formAgentId || undefined,
          source,
          permissions,
        }
        await relayApi.createMasterProject(token, data)
      }

      await loadData()
      closeModal()
    } catch (err) {
      setError(err instanceof Error ? err.message : '저장에 실패했습니다')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (project: MasterProject) => {
    if (!token) return
    if (!confirm(`"${project.name}" 프로젝트를 삭제하시겠습니까?`)) return

    try {
      await relayApi.deleteMasterProject(token, project.id)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : '삭제에 실패했습니다')
    }
  }

  const toggleCommand = (cmd: string) => {
    setFormCommands((prev) =>
      prev.includes(cmd) ? prev.filter((c) => c !== cmd) : [...prev, cmd]
    )
  }

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'online':
        return 'var(--admin-success, var(--success))'
      case 'busy':
        return 'var(--admin-warning, var(--warning))'
      default:
        return 'var(--admin-text-tertiary, var(--text-muted))'
    }
  }

  const getStatusLabel = (status?: string) => {
    switch (status) {
      case 'online':
        return '온라인'
      case 'busy':
        return '작업중'
      default:
        return '오프라인'
    }
  }

  if (loading) {
    return (
      <div className="project-manager">
        <div className="project-loading">프로젝트 정보를 불러오는 중...</div>
      </div>
    )
  }

  return (
    <div className="project-manager">
      <div className="project-header">
        <h2>프로젝트 관리</h2>
        <div className="project-header-actions">
          <button className="refresh-btn" onClick={loadData} title="새로고침">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
          </button>
          <button className="create-btn" onClick={openCreateModal}>
            + 새 프로젝트
          </button>
        </div>
      </div>

      {error && <div className="project-error">{error}</div>}

      {projects.length === 0 ? (
        <div className="empty-projects">
          <div className="empty-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 3h7l2 3h9v13a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
              <line x1="12" y1="11" x2="12" y2="17" />
              <line x1="9" y1="14" x2="15" y2="14" />
            </svg>
          </div>
          <p>등록된 프로젝트가 없습니다</p>
          <p className="empty-hint">새 프로젝트를 추가하여 에이전트에 작업을 할당하세요</p>
        </div>
      ) : (
        <div className="project-list">
          {projects.map((project) => (
            <div key={project.id} className="project-card">
              <div className="project-card-header">
                <div className="project-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 3h7l2 3h9v13a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
                  </svg>
                </div>
                <span className="project-name">{project.name}</span>
              </div>

              {project.description && (
                <p className="project-description">{project.description}</p>
              )}

              <div className="project-meta">
                {project.teamName && (
                  <span className="project-team">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                    {project.teamName}
                  </span>
                )}

                {project.agentId && (
                  <span className="project-agent" style={{ color: getStatusColor(project.agentStatus) }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="10" rx="2" />
                      <circle cx="12" cy="5" r="2" />
                      <path d="M12 7v4" />
                    </svg>
                    {project.agentId} ({getStatusLabel(project.agentStatus)})
                  </span>
                )}
              </div>

              <div className="project-source">
                {project.source.type === 'git' && (
                  <span className="git-url" title={project.source.url}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
                    </svg>
                    {project.source.url.replace('https://github.com/', '')}
                  </span>
                )}
              </div>

              <div className="project-actions">
                <button className="edit-btn" onClick={() => openEditModal(project)}>
                  수정
                </button>
                <button className="delete-btn" onClick={() => handleDelete(project)}>
                  삭제
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{selectedProject ? '프로젝트 수정' : '새 프로젝트 생성'}</h3>
              <button className="close-btn" onClick={closeModal}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label>프로젝트 이름 *</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="예: frontend-app"
                  maxLength={100}
                />
              </div>

              <div className="form-group">
                <label>설명</label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="프로젝트에 대한 간단한 설명"
                  rows={2}
                  maxLength={500}
                />
              </div>

              <div className="form-group">
                <label>Git URL *</label>
                <input
                  type="url"
                  value={formGitUrl}
                  onChange={(e) => setFormGitUrl(e.target.value)}
                  placeholder="https://github.com/user/repo"
                />
              </div>

              <div className="form-group">
                <label>브랜치</label>
                <input
                  type="text"
                  value={formBranch}
                  onChange={(e) => setFormBranch(e.target.value)}
                  placeholder="main"
                />
              </div>

              <div className="form-group">
                <label>소속 팀</label>
                <select value={formTeamId} onChange={(e) => setFormTeamId(e.target.value)}>
                  <option value="">팀 선택 (선택사항)</option>
                  {teams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name} ({team.memberCount}명)
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>담당 에이전트</label>
                <select value={formAgentId} onChange={(e) => setFormAgentId(e.target.value)}>
                  <option value="">에이전트 선택 (선택사항)</option>
                  {agents.map((agent) => (
                    <option key={agent.agentId} value={agent.agentId}>
                      {agent.name} ({getStatusLabel(agent.status)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>허용 명령어</label>
                <div className="command-checkboxes">
                  {DEFAULT_COMMANDS.map((cmd) => (
                    <label key={cmd} className="command-checkbox">
                      <input
                        type="checkbox"
                        checked={formCommands.includes(cmd)}
                        onChange={() => toggleCommand(cmd)}
                      />
                      <span>{cmd}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={closeModal}>
                취소
              </button>
              <button
                className="save-btn"
                onClick={handleSave}
                disabled={saving || !formName.trim() || !formGitUrl.trim()}
              >
                {saving ? '저장 중...' : '저장'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
