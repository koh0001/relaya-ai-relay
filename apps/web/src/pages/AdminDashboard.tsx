import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { relayApi, AgentWithTeams } from '../api'
import { AgentManager } from '../components/AgentManager'
import { ProjectManager } from '../components/ProjectManager'
import { TokenManager } from '../components/TokenManager'
import { ServerSettings } from '../components/ServerSettings'
import type { Invite, User } from '@relaya/shared'
import './AdminDashboard.css'

type DashboardTab = 'overview' | 'agents' | 'projects' | 'users' | 'invites' | 'ai' | 'tokens' | 'server'

interface DashboardStats {
  totalUsers: number
  activeInvites: number
  connectedAgents: number
  aiEnabled: boolean
}

interface AIStatus {
  aiEnabled: boolean
  source: string
  commandMode: boolean
}

export function AdminDashboard() {
  const navigate = useNavigate()
  const { token, role, isAdmin } = useAuth()
  const isMaster = role === 'master'
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview')

  // Data states
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [invites, setInvites] = useState<Invite[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [agents, setAgents] = useState<AgentWithTeams[]>([])
  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Invite form states
  const [expiresInDays, setExpiresInDays] = useState<number | undefined>(7)
  const [maxUses, setMaxUses] = useState<number | undefined>(undefined)
  const [isCreating, setIsCreating] = useState(false)
  const [createdUrl, setCreatedUrl] = useState<string | null>(null)

  // AI config states
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [isSavingApiKey, setIsSavingApiKey] = useState(false)
  const [apiKeySaved, setApiKeySaved] = useState(false)
  const [apiKeyValidation, setApiKeyValidation] = useState<{
    isValid: boolean
    message: string
  } | null>(null)

  // Web base URL for invite links
  const [webBaseUrl, setWebBaseUrl] = useState<string>('')

  // Redirect if not admin
  useEffect(() => {
    if (!isAdmin && !isLoading) {
      navigate('/', { replace: true })
    }
  }, [isAdmin, isLoading, navigate])

  const loadData = useCallback(async () => {
    if (!token) return

    try {
      setIsLoading(true)
      const [inviteData, userData, aiStatusData, webBaseUrlData] = await Promise.all([
        relayApi.getInvites(token),
        relayApi.getUsers(token),
        relayApi.getAIStatus(token),
        relayApi.getWebBaseUrl(),
      ])

      setWebBaseUrl(webBaseUrlData.webBaseUrl)

      setInvites(inviteData)
      setUsers(userData)
      setAiStatus(aiStatusData)

      // Load master-only data
      if (isMaster) {
        const agentsData = await relayApi.getMasterAgents(token)
        setAgents(agentsData)
      }

      // Calculate stats
      const activeInvites = inviteData.filter(inv => {
        if (!inv.isActive) return false
        if (inv.expiresAt && new Date(inv.expiresAt) < new Date()) return false
        if (inv.maxUses !== undefined && inv.uses >= inv.maxUses) return false
        return true
      })

      setStats({
        totalUsers: userData.length,
        activeInvites: activeInvites.length,
        connectedAgents: isMaster ? agents.filter(a => a.status === 'online').length : 0,
        aiEnabled: aiStatusData.aiEnabled,
      })

      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : '데이터를 불러오는데 실패했습니다')
    } finally {
      setIsLoading(false)
    }
  }, [token, isMaster])

  useEffect(() => {
    loadData()
  }, [loadData])

  // API key format validation
  useEffect(() => {
    if (!apiKeyInput.trim()) {
      setApiKeyValidation(null)
      return
    }

    const key = apiKeyInput.trim()
    if (key.startsWith('sk-ant-api')) {
      if (key.length >= 40) {
        setApiKeyValidation({ isValid: true, message: '유효한 API 키 형식입니다' })
      } else {
        setApiKeyValidation({ isValid: false, message: 'API 키가 너무 짧습니다' })
      }
    } else if (key.startsWith('sk-')) {
      setApiKeyValidation({ isValid: false, message: 'Anthropic API 키는 sk-ant-api로 시작해야 합니다' })
    } else {
      setApiKeyValidation({ isValid: false, message: '올바른 API 키 형식이 아닙니다' })
    }
  }, [apiKeyInput])

  const handleCreateInvite = async () => {
    if (!token) return

    setIsCreating(true)
    setError(null)
    setCreatedUrl(null)

    try {
      const result = await relayApi.createInvite(token, expiresInDays, maxUses)
      setCreatedUrl(result.url)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : '초대 링크 생성에 실패했습니다')
    } finally {
      setIsCreating(false)
    }
  }

  const handleDeactivate = async (code: string) => {
    if (!token) return

    try {
      await relayApi.deactivateInvite(token, code)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : '비활성화에 실패했습니다')
    }
  }

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url)
  }

  const handleSaveApiKey = async () => {
    if (!token || !apiKeyInput.trim()) return

    // Validate API key format before submitting
    if (apiKeyValidation && !apiKeyValidation.isValid) {
      setError(apiKeyValidation.message)
      return
    }

    setIsSavingApiKey(true)
    setError(null)

    try {
      await relayApi.saveAIConfig(token, apiKeyInput.trim())
      setApiKeySaved(true)
      setApiKeyInput('')
      const newStatus = await relayApi.getAIStatus(token)
      setAiStatus(newStatus)
      setTimeout(() => setApiKeySaved(false), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'API 키 저장에 실패했습니다')
    } finally {
      setIsSavingApiKey(false)
    }
  }

  const handleChangeRole = async (userId: string, currentRole: 'user' | 'admin' | 'master') => {
    if (!token) return
    if (currentRole === 'master') return

    const newRole = currentRole === 'admin' ? 'user' : 'admin'
    const confirmMessage = newRole === 'admin'
      ? '이 사용자를 관리자로 지정하시겠습니까?'
      : '이 사용자의 관리자 권한을 제거하시겠습니까?'

    if (!confirm(confirmMessage)) return

    try {
      await relayApi.updateUserRole(token, userId, newRole)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : '권한 변경에 실패했습니다')
    }
  }

  const formatExpiry = (expiresAt?: string) => {
    if (!expiresAt) return '무제한'
    const date = new Date(expiresAt)
    const now = new Date()
    const diff = date.getTime() - now.getTime()
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24))
    if (days < 0) return '만료됨'
    if (days === 0) return '오늘 만료'
    return `${days}일 후 만료`
  }

  const activeInvites = invites.filter(inv => {
    if (!inv.isActive) return false
    if (inv.expiresAt && new Date(inv.expiresAt) < new Date()) return false
    if (inv.maxUses !== undefined && inv.uses >= inv.maxUses) return false
    return true
  })

  if (isLoading) {
    return (
      <div className="admin-dashboard">
        <div className="dashboard-loading">
          <span>로딩 중...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-dashboard">
      <header className="dashboard-header">
        <button className="back-btn" onClick={() => navigate(-1)} title="뒤로">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </button>
        <h1>관리자 대시보드</h1>
        <span className={`role-badge ${isMaster ? 'master' : 'admin'}`}>
          {isMaster ? 'Master' : 'Admin'}
        </span>
      </header>

      <nav className="dashboard-nav">
        <button
          className={activeTab === 'overview' ? 'active' : ''}
          onClick={() => setActiveTab('overview')}
        >
          개요
        </button>
        {isMaster && (
          <button
            className={activeTab === 'agents' ? 'active' : ''}
            onClick={() => setActiveTab('agents')}
          >
            에이전트
          </button>
        )}
        {isMaster && (
          <button
            className={activeTab === 'projects' ? 'active' : ''}
            onClick={() => setActiveTab('projects')}
          >
            프로젝트
          </button>
        )}
        <button
          className={activeTab === 'users' ? 'active' : ''}
          onClick={() => setActiveTab('users')}
        >
          사용자
        </button>
        <button
          className={activeTab === 'invites' ? 'active' : ''}
          onClick={() => setActiveTab('invites')}
        >
          초대 링크
        </button>
        <button
          className={activeTab === 'ai' ? 'active' : ''}
          onClick={() => setActiveTab('ai')}
        >
          AI 설정
        </button>
        {isMaster && (
          <button
            className={activeTab === 'tokens' ? 'active' : ''}
            onClick={() => setActiveTab('tokens')}
          >
            토큰 관리
          </button>
        )}
        {isMaster && (
          <button
            className={activeTab === 'server' ? 'active' : ''}
            onClick={() => setActiveTab('server')}
          >
            서버 설정
          </button>
        )}
      </nav>

      {error && <div className="dashboard-error">{error}</div>}

      <main className="dashboard-content">
        {activeTab === 'overview' && (
          <div className="overview-section">
            <h2>시스템 현황</h2>
            <div className="stats-grid">
              <div className="stat-card users">
                <div className="stat-icon users">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                </div>
                <div className="stat-info">
                  <span className="stat-value">{stats?.totalUsers ?? 0}</span>
                  <span className="stat-label">사용자</span>
                </div>
              </div>

              <div className="stat-card invites">
                <div className="stat-icon invites">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                  </svg>
                </div>
                <div className="stat-info">
                  <span className="stat-value">{stats?.activeInvites ?? 0}</span>
                  <span className="stat-label">초대 링크</span>
                </div>
              </div>

              {isMaster && (
                <div className="stat-card agents">
                  <div className="stat-icon agents">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="10" rx="2" />
                      <circle cx="12" cy="5" r="2" />
                      <path d="M12 7v4" />
                    </svg>
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">{agents.filter(a => a.status === 'online').length}</span>
                    <span className="stat-label">에이전트</span>
                  </div>
                </div>
              )}

              <div className="stat-card ai">
                <div className={`stat-icon ai ${stats?.aiEnabled ? 'enabled' : 'disabled'}`}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2L2 7l10 5 10-5-10-5z" />
                    <path d="M2 17l10 5 10-5" />
                    <path d="M2 12l10 5 10-5" />
                  </svg>
                </div>
                <div className="stat-info">
                  <span className="stat-value">{stats?.aiEnabled ? 'ON' : 'OFF'}</span>
                  <span className="stat-label">AI 응답</span>
                </div>
              </div>
            </div>

            <div className="quick-actions">
              <h3>빠른 작업</h3>
              <div className="action-buttons">
                <button className="action-btn" onClick={() => setActiveTab('invites')}>
                  + 초대 링크 생성
                </button>
                <button className="action-btn" onClick={() => setActiveTab('users')}>
                  사용자 관리
                </button>
                {isMaster && (
                  <button className="action-btn" onClick={() => setActiveTab('agents')}>
                    에이전트 관리
                  </button>
                )}
                {isMaster && (
                  <button className="action-btn" onClick={() => setActiveTab('projects')}>
                    프로젝트 관리
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'agents' && isMaster && (
          <div className="agents-section">
            <AgentManager />
          </div>
        )}

        {activeTab === 'projects' && isMaster && (
          <div className="projects-section">
            <ProjectManager />
          </div>
        )}

        {activeTab === 'users' && (
          <div className="users-section">
            <h2>등록된 사용자 ({users.length})</h2>
            {users.length === 0 ? (
              <p className="empty-message">등록된 사용자가 없습니다</p>
            ) : (
              <div className="user-list">
                {users.map((user) => (
                  <div key={user.id} className="user-item">
                    <span className="user-nickname">{user.nickname}</span>
                    <span className={`user-role ${user.role}`}>
                      {user.role === 'master' ? '마스터' : user.role === 'admin' ? '관리자' : '사용자'}
                    </span>
                    {user.role !== 'master' && isMaster && (
                      <button
                        className={`user-role-btn ${user.role === 'admin' ? 'demote' : ''}`}
                        onClick={() => handleChangeRole(user.id, user.role)}
                      >
                        {user.role === 'admin' ? '권한 해제' : '관리자 지정'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'invites' && (
          <div className="invites-section">
            <h2>초대 링크 관리</h2>

            <div className="invite-form">
              <h3>새 초대 링크 생성</h3>
              <div className="form-row">
                <label>만료 기간</label>
                <select
                  value={expiresInDays ?? 'none'}
                  onChange={(e) => setExpiresInDays(e.target.value === 'none' ? undefined : Number(e.target.value))}
                >
                  <option value="1">1일</option>
                  <option value="3">3일</option>
                  <option value="7">7일</option>
                  <option value="14">14일</option>
                  <option value="30">30일</option>
                  <option value="none">무제한</option>
                </select>
              </div>

              <div className="form-row">
                <label>최대 사용 횟수</label>
                <select
                  value={maxUses ?? 'none'}
                  onChange={(e) => setMaxUses(e.target.value === 'none' ? undefined : Number(e.target.value))}
                >
                  <option value="1">1명</option>
                  <option value="5">5명</option>
                  <option value="10">10명</option>
                  <option value="20">20명</option>
                  <option value="none">무제한</option>
                </select>
              </div>

              <button
                className="create-btn"
                onClick={handleCreateInvite}
                disabled={isCreating}
              >
                {isCreating ? '생성 중...' : '+ 초대 링크 생성'}
              </button>

              {createdUrl && (
                <div className="created-url">
                  <input type="text" value={createdUrl} readOnly />
                  <button onClick={() => handleCopyUrl(createdUrl)}>복사</button>
                </div>
              )}
            </div>

            <div className="invite-list-section">
              <h3>활성 초대 링크 ({activeInvites.length})</h3>
              {activeInvites.length === 0 ? (
                <p className="empty-message">활성 초대 링크가 없습니다</p>
              ) : (
                <div className="invite-list">
                  {activeInvites.map((invite) => (
                    <div key={invite.code} className="invite-item">
                      <div className="invite-info">
                        <code>{invite.code}</code>
                        <span className="invite-meta">
                          {formatExpiry(invite.expiresAt)} | 사용: {invite.uses}/{invite.maxUses ?? '무제한'}
                        </span>
                      </div>
                      <div className="invite-actions">
                        <button
                          className="copy-btn"
                          onClick={() => handleCopyUrl(`${webBaseUrl || window.location.origin}/join/${invite.code}`)}
                        >
                          복사
                        </button>
                        <button
                          className="deactivate-btn"
                          onClick={() => handleDeactivate(invite.code)}
                        >
                          비활성화
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="ai-section">
            <h2>AI 설정</h2>

            <div className="ai-status-card">
              <div className={`ai-status-indicator ${aiStatus?.aiEnabled ? 'enabled' : 'disabled'}`}>
                {aiStatus?.aiEnabled ? '활성' : '비활성'}
              </div>
              <p className="ai-status-text">
                {aiStatus?.source === 'env'
                  ? 'AI 응답 활성화됨 (환경변수로 설정됨)'
                  : aiStatus?.source === 'admin'
                  ? 'AI 응답 활성화됨 (관리자 키 사용 중)'
                  : 'AI 응답 비활성화 (명령 모드)'}
              </p>
            </div>

            {aiStatus?.source === 'env' ? (
              <div className="ai-env-notice">
                <p>환경변수로 설정되어 있어 UI에서 변경할 수 없습니다</p>
                <div className="form-row">
                  <label>API 키</label>
                  <input type="password" value="********" disabled />
                </div>
              </div>
            ) : (
              <div className="ai-config-form">
                <div className="form-row api-key-row">
                  <label>Anthropic API 키</label>
                  <input
                    type="password"
                    className={apiKeyValidation ? (apiKeyValidation.isValid ? 'valid' : 'invalid') : ''}
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder={aiStatus?.source === 'admin' ? 'sk-ant-...****' : 'sk-ant-api...'}
                  />
                  <button
                    className="save-btn"
                    onClick={handleSaveApiKey}
                    disabled={isSavingApiKey || !apiKeyValidation?.isValid}
                  >
                    {isSavingApiKey ? '저장 중...' : '저장'}
                  </button>
                </div>

                {apiKeyValidation && (
                  <span className={`api-key-validation ${apiKeyValidation.isValid ? 'valid' : 'invalid'}`}>
                    {apiKeyValidation.isValid ? '✓' : '✗'} {apiKeyValidation.message}
                  </span>
                )}

                {apiKeySaved && <span className="save-success">저장되었습니다!</span>}

                <p className="api-key-help">
                  API 키가 없으신가요?{' '}
                  <a
                    href="https://console.anthropic.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Anthropic Console에서 발급받기 &rarr;
                  </a>
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'tokens' && isMaster && (
          <div className="tokens-section">
            <h2>에이전트 토큰 관리</h2>
            <TokenManager />
          </div>
        )}

        {activeTab === 'server' && isMaster && (
          <div className="server-section">
            <h2>서버 설정</h2>
            <ServerSettings />
          </div>
        )}
      </main>
    </div>
  )
}
