import { useState, useEffect, useCallback } from 'react'
import { relayApi } from '../api'
import type { Project, PermissionConfig, ProjectSource, ToolType } from '@relaya/shared'
import './ProjectSettings.css'

const ALL_TOOLS: ToolType[] = ['Read', 'Edit', 'Write', 'Bash', 'Glob', 'Grep', 'WebSearch', 'WebFetch']

export function ProjectSettings() {
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Create form state
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newProject, setNewProject] = useState({
    id: '',
    name: '',
    sourceType: 'local' as 'local' | 'git',
    path: '',
    gitUrl: '',
    gitBranch: 'main',
  })
  const [isCreating, setIsCreating] = useState(false)

  // Edit form state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editPermissions, setEditPermissions] = useState<PermissionConfig | null>(null)
  const [newBashCommand, setNewBashCommand] = useState('')

  const loadProjects = useCallback(async () => {
    try {
      const data = await relayApi.getProjects()
      setProjects(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load projects')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadProjects()
  }, [loadProjects])

  const handleCreate = async () => {
    if (!newProject.id || !newProject.name) {
      setError('ID와 이름을 입력해주세요')
      return
    }

    const source: ProjectSource = newProject.sourceType === 'local'
      ? { type: 'local', path: newProject.path }
      : { type: 'git', url: newProject.gitUrl, branch: newProject.gitBranch }

    if (newProject.sourceType === 'local' && !newProject.path) {
      setError('경로를 입력해주세요')
      return
    }
    if (newProject.sourceType === 'git' && !newProject.gitUrl) {
      setError('Git URL을 입력해주세요')
      return
    }

    setIsCreating(true)
    setError(null)

    try {
      await relayApi.createProject({
        id: newProject.id,
        name: newProject.name,
        source,
      })
      setShowCreateForm(false)
      setNewProject({ id: '', name: '', sourceType: 'local', path: '', gitUrl: '', gitBranch: 'main' })
      await loadProjects()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project')
    } finally {
      setIsCreating(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('정말 이 프로젝트를 삭제하시겠습니까?')) return

    try {
      await relayApi.deleteProject(id)
      await loadProjects()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project')
    }
  }

  const handleEditPermissions = (project: Project) => {
    setEditingId(project.id)
    setEditPermissions(project.permissions || { allowedTools: ['Read', 'Edit', 'Write'], bashCommands: ['build', 'test', 'lint'] })
  }

  const handleToggleTool = (tool: ToolType) => {
    if (!editPermissions) return
    const tools = editPermissions.allowedTools || []
    if (tools.includes(tool)) {
      setEditPermissions({ ...editPermissions, allowedTools: tools.filter(t => t !== tool) })
    } else {
      setEditPermissions({ ...editPermissions, allowedTools: [...tools, tool] })
    }
  }

  const handleAddBashCommand = () => {
    if (!editPermissions || !newBashCommand.trim()) return
    const normalizedCommand = newBashCommand.trim()
    const commands = editPermissions.bashCommands || []
    // Case-insensitive duplicate check
    const isDuplicate = commands.some(
      cmd => cmd.toLowerCase() === normalizedCommand.toLowerCase()
    )
    if (!isDuplicate) {
      setEditPermissions({ ...editPermissions, bashCommands: [...commands, normalizedCommand] })
    }
    setNewBashCommand('')
  }

  const handleRemoveBashCommand = (cmd: string) => {
    if (!editPermissions) return
    const commands = editPermissions.bashCommands || []
    setEditPermissions({ ...editPermissions, bashCommands: commands.filter(c => c !== cmd) })
  }

  const handleSavePermissions = async () => {
    if (!editingId || !editPermissions) return

    try {
      await relayApi.updateProjectPermissions(editingId, editPermissions)
      setEditingId(null)
      setEditPermissions(null)
      await loadProjects()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update permissions')
    }
  }

  const getSourceDisplay = (source: ProjectSource) => {
    if (source.type === 'local') {
      return `📁 ${source.path}`
    }
    return `🔗 ${source.url} (${source.branch})`
  }

  if (isLoading) {
    return <div className="project-loading">로딩 중...</div>
  }

  return (
    <div className="project-settings">
      {error && <div className="project-error">{error}</div>}

      {/* Create Project Section */}
      <div className="project-section">
        <div className="section-header">
          <h3>프로젝트 목록 ({projects.length})</h3>
          <button
            className="add-project-btn"
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            {showCreateForm ? '취소' : '+ 프로젝트 추가'}
          </button>
        </div>

        {showCreateForm && (
          <div className="create-form">
            <div className="form-row">
              <label>ID</label>
              <input
                type="text"
                placeholder="my-project"
                value={newProject.id}
                onChange={e => setNewProject({ ...newProject, id: e.target.value })}
              />
            </div>
            <div className="form-row">
              <label>이름</label>
              <input
                type="text"
                placeholder="My Project"
                value={newProject.name}
                onChange={e => setNewProject({ ...newProject, name: e.target.value })}
              />
            </div>
            <div className="form-row">
              <label>소스 유형</label>
              <select
                value={newProject.sourceType}
                onChange={e => setNewProject({ ...newProject, sourceType: e.target.value as 'local' | 'git' })}
              >
                <option value="local">로컬 폴더</option>
                <option value="git">Git 저장소</option>
              </select>
            </div>
            {newProject.sourceType === 'local' ? (
              <div className="form-row">
                <label>경로</label>
                <input
                  type="text"
                  placeholder="C:/path/to/project"
                  value={newProject.path}
                  onChange={e => setNewProject({ ...newProject, path: e.target.value })}
                />
              </div>
            ) : (
              <>
                <div className="form-row">
                  <label>Git URL</label>
                  <input
                    type="text"
                    placeholder="https://github.com/user/repo.git"
                    value={newProject.gitUrl}
                    onChange={e => setNewProject({ ...newProject, gitUrl: e.target.value })}
                  />
                </div>
                <div className="form-row">
                  <label>Branch</label>
                  <input
                    type="text"
                    placeholder="main"
                    value={newProject.gitBranch}
                    onChange={e => setNewProject({ ...newProject, gitBranch: e.target.value })}
                  />
                </div>
              </>
            )}
            <button
              className="create-btn"
              onClick={handleCreate}
              disabled={isCreating}
            >
              {isCreating ? '생성 중...' : '프로젝트 생성'}
            </button>
          </div>
        )}
      </div>

      {/* Project List */}
      {projects.length === 0 ? (
        <p className="empty-message">등록된 프로젝트가 없습니다</p>
      ) : (
        <div className="project-list">
          {projects.map(project => (
            <div key={project.id} className="project-item">
              <div className="project-header">
                <div className="project-info">
                  <span className="project-name">{project.name}</span>
                  <code className="project-id">{project.id}</code>
                </div>
                <div className="project-actions">
                  <button
                    className="edit-btn"
                    onClick={() => handleEditPermissions(project)}
                  >
                    권한 설정
                  </button>
                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(project.id)}
                  >
                    삭제
                  </button>
                </div>
              </div>
              <div className="project-source">{getSourceDisplay(project.source)}</div>

              {project.permissions && (
                <div className="project-permissions-preview">
                  <span className="perm-label">도구:</span>
                  <span className="perm-tools">
                    {project.permissions.allowedTools?.join(', ') || 'None'}
                  </span>
                  <span className="perm-label">명령어:</span>
                  <span className="perm-commands">
                    {project.permissions.bashCommands?.join(', ') || 'None'}
                  </span>
                </div>
              )}

              {/* Permission Edit Modal */}
              {editingId === project.id && editPermissions && (
                <div className="permission-editor">
                  <h4>권한 설정</h4>

                  <div className="perm-section">
                    <label>허용된 도구</label>
                    <div className="tool-checkboxes">
                      {ALL_TOOLS.map(tool => (
                        <label key={tool} className="tool-checkbox">
                          <input
                            type="checkbox"
                            checked={editPermissions.allowedTools?.includes(tool) || false}
                            onChange={() => handleToggleTool(tool)}
                          />
                          <span>{tool}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="perm-section">
                    <label>허용된 Bash 명령어</label>
                    <div className="bash-commands">
                      {editPermissions.bashCommands?.map(cmd => (
                        <span key={cmd} className="bash-tag">
                          {cmd}
                          <button onClick={() => handleRemoveBashCommand(cmd)}>×</button>
                        </span>
                      ))}
                    </div>
                    <div className="add-bash-row">
                      <input
                        type="text"
                        placeholder="명령어 추가"
                        value={newBashCommand}
                        onChange={e => setNewBashCommand(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleAddBashCommand()}
                      />
                      <button onClick={handleAddBashCommand}>추가</button>
                    </div>
                  </div>

                  <div className="perm-actions">
                    <button className="cancel-btn" onClick={() => { setEditingId(null); setEditPermissions(null) }}>
                      취소
                    </button>
                    <button className="save-btn" onClick={handleSavePermissions}>
                      저장
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
