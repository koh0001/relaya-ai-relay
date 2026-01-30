import { useState, useEffect, useMemo } from 'react'
import { relayApi, AgentToken, AgentInvite, getApiBaseUrl } from '../api'
import { useAuth } from '../hooks/useAuth'
import './TokenManager.css'

export function TokenManager() {
  const { token } = useAuth()
  const [tokens, setTokens] = useState<AgentToken[]>([])
  const [invites, setInvites] = useState<AgentInvite[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Create token form
  const [showCreateToken, setShowCreateToken] = useState(false)
  const [newTokenName, setNewTokenName] = useState('')
  const [newTokenExpiry, setNewTokenExpiry] = useState<number | ''>('')
  const [createdToken, setCreatedToken] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  // Create invite
  const [createdInvite, setCreatedInvite] = useState<{ code: string; expiresAt: string } | null>(null)
  const [isCreatingInvite, setIsCreatingInvite] = useState(false)
  const [copiedCommand, setCopiedCommand] = useState(false)

  // Generate relay WebSocket URL from API base URL
  const relayWsUrl = useMemo(() => {
    const apiBase = getApiBaseUrl()
    // Convert http(s):// to ws(s)://
    const wsBase = apiBase.replace(/^http/, 'ws')
    return `${wsBase}/ws/agent`
  }, [])

  const loadData = async () => {
    if (!token) return
    try {
      setLoading(true)
      const [tokensData, invitesData] = await Promise.all([
        relayApi.getTokens(token),
        relayApi.getAgentInvites(token),
      ])
      setTokens(tokensData)
      setInvites(invitesData)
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

  const handleCreateToken = async () => {
    if (!token || !newTokenName.trim()) return

    setIsCreating(true)
    try {
      const result = await relayApi.createToken(
        token,
        newTokenName.trim(),
        newTokenExpiry ? Number(newTokenExpiry) : undefined
      )
      setCreatedToken(result.token)
      setNewTokenName('')
      setNewTokenExpiry('')
      await loadData()
    } catch (err) {
      setError('토큰 생성에 실패했습니다')
      console.error(err)
    } finally {
      setIsCreating(false)
    }
  }

  const handleRevokeToken = async (tokenPrefix: string) => {
    if (!token) return
    if (!confirm('이 토큰을 폐기하시겠습니까? 해당 토큰을 사용하는 에이전트는 더 이상 연결할 수 없습니다.')) return

    try {
      await relayApi.revokeToken(token, tokenPrefix)
      await loadData()
    } catch (err) {
      setError('토큰 폐기에 실패했습니다')
      console.error(err)
    }
  }

  const handleDeleteToken = async (tokenPrefix: string) => {
    if (!token) return
    if (!confirm('이 토큰을 완전히 삭제하시겠습니까?')) return

    try {
      await relayApi.deleteToken(token, tokenPrefix)
      await loadData()
    } catch (err) {
      setError('토큰 삭제에 실패했습니다')
      console.error(err)
    }
  }

  const handleCreateInvite = async () => {
    if (!token) return

    setIsCreatingInvite(true)
    try {
      const result = await relayApi.createAgentInvite(token, 10) // 10분 유효
      setCreatedInvite({ code: result.code, expiresAt: result.expiresAt })
      await loadData()
    } catch (err) {
      setError('초대 코드 생성에 실패했습니다')
      console.error(err)
    } finally {
      setIsCreatingInvite(false)
    }
  }

  const handleDeleteInvite = async (code: string) => {
    if (!token) return

    try {
      await relayApi.deleteAgentInvite(token, code)
      await loadData()
    } catch (err) {
      setError('초대 코드 삭제에 실패했습니다')
      console.error(err)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  // Generate agent register command with invite code
  const generateRegisterCommand = (code: string) => {
    return `relaya-agent register ${code}`
  }

  // Copy command to clipboard with feedback
  const copyCommand = (code: string) => {
    const command = generateRegisterCommand(code)
    navigator.clipboard.writeText(command)
    setCopiedCommand(true)
    setTimeout(() => setCopiedCommand(false), 2000)
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('ko-KR')
  }

  const getTimeRemaining = (expiresAt: string) => {
    const now = new Date()
    const expires = new Date(expiresAt)
    const diff = expires.getTime() - now.getTime()

    if (diff < 0) return '만료됨'

    const minutes = Math.floor(diff / 60000)
    if (minutes < 60) return `${minutes}분 남음`

    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}시간 남음`

    const days = Math.floor(hours / 24)
    return `${days}일 남음`
  }

  const activeInvites = invites.filter(inv => {
    if (inv.usedAt) return false
    if (inv.expiresAt && new Date(inv.expiresAt) < new Date()) return false
    return true
  })

  if (loading) {
    return (
      <div className="token-manager">
        <div className="token-loading">토큰 정보를 불러오는 중...</div>
      </div>
    )
  }

  return (
    <div className="token-manager">
      {error && <div className="token-error">{error}</div>}

      {/* 에이전트 초대 코드 섹션 */}
      <section className="token-section invite-section">
        <div className="section-header">
          <h3>에이전트 초대 코드</h3>
          <button
            className="create-invite-btn"
            onClick={handleCreateInvite}
            disabled={isCreatingInvite}
          >
            {isCreatingInvite ? '생성 중...' : '+ 초대 코드 생성'}
          </button>
        </div>

        <p className="section-description">
          에이전트를 쉽게 등록할 수 있는 1회용 초대 코드입니다.
          에이전트에서 <code>npx relaya register [코드]</code>로 등록할 수 있습니다.
        </p>

        {createdInvite && (
          <div className="created-invite-banner">
            <div className="invite-code-display">
              <span className="invite-code">{createdInvite.code}</span>
              <button
                className="copy-btn"
                onClick={() => copyToClipboard(createdInvite.code)}
                title="코드 복사"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              </button>
            </div>

            <div className="invite-command-section">
              <label>실행 명령어</label>
              <div className="invite-command-display">
                <code className="invite-command">{generateRegisterCommand(createdInvite.code)}</code>
                <button
                  className={`copy-command-btn ${copiedCommand ? 'copied' : ''}`}
                  onClick={() => copyCommand(createdInvite.code)}
                  title="명령어 복사"
                >
                  {copiedCommand ? (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      복사됨
                    </>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                      명령어 복사
                    </>
                  )}
                </button>
              </div>
              <p className="command-help">
                에이전트 설치 후 위 명령어를 실행하세요.
                릴레이 URL: <code>{relayWsUrl}</code>
              </p>
            </div>

            <div className="invite-meta">
              <span>{getTimeRemaining(createdInvite.expiresAt)}</span>
              <button className="dismiss-btn" onClick={() => setCreatedInvite(null)}>닫기</button>
            </div>
          </div>
        )}

        {activeInvites.length === 0 ? (
          <p className="no-items">활성 초대 코드가 없습니다</p>
        ) : (
          <div className="invite-list">
            {activeInvites.map(invite => (
              <div key={invite.code} className="invite-item">
                <span className="invite-code">{invite.code}</span>
                <span className="invite-expiry">{invite.expiresAt ? getTimeRemaining(invite.expiresAt) : '무제한'}</span>
                <button
                  className="copy-btn small"
                  onClick={() => copyToClipboard(invite.code)}
                  title="코드 복사"
                >
                  코드
                </button>
                <button
                  className="copy-cmd-btn small"
                  onClick={() => copyCommand(invite.code)}
                  title="명령어 복사"
                >
                  명령어
                </button>
                <button
                  className="delete-btn small"
                  onClick={() => handleDeleteInvite(invite.code)}
                  title="삭제"
                >
                  삭제
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 토큰 목록 섹션 */}
      <section className="token-section">
        <div className="section-header">
          <h3>에이전트 토큰</h3>
          <button
            className="create-token-btn"
            onClick={() => setShowCreateToken(!showCreateToken)}
          >
            {showCreateToken ? '취소' : '+ 토큰 생성'}
          </button>
        </div>

        {/* 토큰 생성 폼 */}
        {showCreateToken && (
          <div className="create-token-form">
            <div className="form-row">
              <input
                type="text"
                placeholder="토큰 이름 (예: Production Agent)"
                value={newTokenName}
                onChange={e => setNewTokenName(e.target.value)}
                className="token-name-input"
              />
              <select
                value={newTokenExpiry}
                onChange={e => setNewTokenExpiry(e.target.value === '' ? '' : Number(e.target.value))}
                className="token-expiry-select"
              >
                <option value="">만료 없음</option>
                <option value="7">7일</option>
                <option value="30">30일</option>
                <option value="90">90일</option>
                <option value="365">1년</option>
              </select>
              <button
                className="create-btn"
                onClick={handleCreateToken}
                disabled={!newTokenName.trim() || isCreating}
              >
                {isCreating ? '생성 중...' : '생성'}
              </button>
            </div>
          </div>
        )}

        {/* 생성된 토큰 표시 */}
        {createdToken && (
          <div className="created-token-banner">
            <div className="token-warning">
              이 토큰은 다시 볼 수 없습니다. 지금 복사해두세요!
            </div>
            <div className="token-display">
              <code className="token-value">{createdToken}</code>
              <button
                className="copy-btn"
                onClick={() => copyToClipboard(createdToken)}
                title="복사"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              </button>
            </div>
            <button className="dismiss-btn" onClick={() => setCreatedToken(null)}>확인</button>
          </div>
        )}

        {/* 토큰 목록 */}
        {tokens.length === 0 ? (
          <p className="no-items">등록된 토큰이 없습니다</p>
        ) : (
          <div className="token-list">
            {tokens.map(t => (
              <div key={t.tokenPreview} className={`token-item ${!t.isActive ? 'inactive' : ''}`}>
                <div className="token-info">
                  <div className="token-header">
                    <span className="token-name">{t.name}</span>
                    <span className={`token-status ${t.isActive ? 'active' : 'revoked'}`}>
                      {t.isActive ? '활성' : '폐기됨'}
                    </span>
                  </div>
                  <div className="token-preview">
                    <code>{t.token}</code>
                  </div>
                  <div className="token-meta">
                    <span>생성: {formatDate(t.createdAt)}</span>
                    {t.lastUsedAt && (
                      <span>마지막 사용: {formatDate(t.lastUsedAt)}</span>
                    )}
                    {t.lastUsedBy && (
                      <span>에이전트: {t.lastUsedBy}</span>
                    )}
                    <span>사용 횟수: {t.usageCount}</span>
                    {t.expiresAt && (
                      <span className={new Date(t.expiresAt) < new Date() ? 'expired' : ''}>
                        만료: {formatDate(t.expiresAt)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="token-actions">
                  {t.isActive && (
                    <button
                      className="revoke-btn"
                      onClick={() => handleRevokeToken(t.tokenPreview)}
                      title="폐기"
                    >
                      폐기
                    </button>
                  )}
                  <button
                    className="delete-btn"
                    onClick={() => handleDeleteToken(t.tokenPreview)}
                    title="삭제"
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
