import { useState, useEffect, useCallback } from 'react'
import { relayApi } from '../api'
import { useAuth } from '../hooks/useAuth'
import { AgentManager } from './AgentManager'
import type { Invite, User } from '@relaya/shared'
import './AdminPanel.css'

interface AIStatus {
  aiEnabled: boolean
  source: string
  commandMode: boolean
}

export function AdminPanel() {
  const { token, role } = useAuth()
  const isMaster = role === 'master'
  const [invites, setInvites] = useState<Invite[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Create invite form state
  const [expiresInDays, setExpiresInDays] = useState<number | undefined>(7)
  const [maxUses, setMaxUses] = useState<number | undefined>(undefined)
  const [isCreating, setIsCreating] = useState(false)
  const [createdUrl, setCreatedUrl] = useState<string | null>(null)

  // AI config state
  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null)
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [isSavingApiKey, setIsSavingApiKey] = useState(false)
  const [apiKeySaved, setApiKeySaved] = useState(false)
  const [apiKeyValidation, setApiKeyValidation] = useState<{
    isValid: boolean
    message: string
  } | null>(null)

  const loadData = useCallback(async () => {
    if (!token) return

    try {
      const [inviteData, userData, aiStatusData] = await Promise.all([
        relayApi.getInvites(token),
        relayApi.getUsers(token),
        relayApi.getAIStatus(token),
      ])
      setInvites(inviteData)
      setUsers(userData)
      setAiStatus(aiStatusData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data')
    } finally {
      setIsLoading(false)
    }
  }, [token])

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

    // Check Anthropic API key format: sk-ant-api...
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
      await loadData() // Refresh list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create invite')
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
      setError(err instanceof Error ? err.message : 'Failed to deactivate invite')
    }
  }

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url)
  }

  const handleSaveApiKey = async () => {
    if (!token || !apiKeyInput.trim()) return

    setIsSavingApiKey(true)
    setError(null)

    try {
      await relayApi.saveAIConfig(token, apiKeyInput.trim())
      setApiKeySaved(true)
      setApiKeyInput('')
      // Reload AI status to reflect the change
      const newStatus = await relayApi.getAIStatus(token)
      setAiStatus(newStatus)
      setTimeout(() => setApiKeySaved(false), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save API key')
    } finally {
      setIsSavingApiKey(false)
    }
  }

  const handleChangeRole = async (userId: string, currentRole: 'user' | 'admin' | 'master') => {
    if (!token) return

    // Master role cannot be changed through UI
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
      setError(err instanceof Error ? err.message : 'Failed to update user role')
    }
  }

  const getAIStatusDisplay = () => {
    if (!aiStatus) return null

    if (aiStatus.source === 'env') {
      return { emoji: '\uD83D\uDFE2', text: 'AI 응답 활성화됨 (환경변수로 설정됨)' }
    } else if (aiStatus.source === 'admin') {
      return { emoji: '\uD83D\uDFE2', text: 'AI 응답 활성화됨 (관리자 키 사용 중)' }
    } else {
      return { emoji: '\uD83D\uDFE1', text: 'AI 응답 비활성화 (명령 모드)' }
    }
  }

  const getMaskedApiKey = () => {
    if (aiStatus?.source === 'admin') {
      return 'sk-ant-...****'
    }
    return ''
  }

  const activeInvites = invites.filter(inv => {
    if (!inv.isActive) return false
    if (inv.expiresAt && new Date(inv.expiresAt) < new Date()) return false
    if (inv.maxUses !== undefined && inv.uses >= inv.maxUses) return false
    return true
  })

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

  if (isLoading) {
    return <div className="admin-loading">로딩 중...</div>
  }

  const statusDisplay = getAIStatusDisplay()

  return (
    <div className="admin-panel">
      {/* Agent Management Section (Master only) */}
      {isMaster && (
        <div className="admin-section agent-section">
          <AgentManager />
        </div>
      )}

      {/* AI Settings Section */}
      <div className="admin-section">
        <h3>AI 설정</h3>

        {statusDisplay && (
          <div className="ai-status">
            <span className="ai-status-indicator">{statusDisplay.emoji}</span>
            <span className="ai-status-text">{statusDisplay.text}</span>
          </div>
        )}

        {aiStatus?.source === 'env' ? (
          <div className="ai-env-notice">
            <p className="ai-info-text">환경변수로 설정되어 있어 UI에서 변경할 수 없습니다</p>
            <div className="form-row">
              <label>API 키</label>
              <input
                type="password"
                className="api-key-input"
                value="********"
                disabled
              />
            </div>
          </div>
        ) : (
          <div className="ai-config-form">
            <div className="form-row api-key-row">
              <label>API 키</label>
              <input
                type="password"
                className={`api-key-input ${apiKeyValidation ? (apiKeyValidation.isValid ? 'valid' : 'invalid') : ''}`}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={getMaskedApiKey() || 'sk-ant-api...'}
              />
              <button
                className="save-api-key-btn"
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
                className="api-key-link"
              >
                Anthropic Console에서 발급받기 &rarr;
              </a>
            </p>
          </div>
        )}
      </div>

      {/* Create Invite Section */}
      <div className="admin-section">
        <h3>새 초대 링크 생성</h3>

        <div className="invite-form">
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
        </div>

        {createdUrl && (
          <div className="created-url">
            <input type="text" value={createdUrl} readOnly />
            <button onClick={() => handleCopyUrl(createdUrl)}>복사</button>
          </div>
        )}
      </div>

      {error && <div className="admin-error">{error}</div>}

      {/* Active Invites */}
      <div className="admin-section">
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
                    onClick={() => handleCopyUrl(`${window.location.origin}/join/${invite.code}`)}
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

      {/* Users */}
      <div className="admin-section">
        <h3>등록된 사용자 ({users.length})</h3>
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
                {user.role !== 'master' && (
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
    </div>
  )
}
