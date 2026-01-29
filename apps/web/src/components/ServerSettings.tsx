import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../hooks/useAuth'
import { relayApi, type ServerSettings as ServerSettingsType } from '../api'
import './ServerSettings.css'

interface SettingsState {
  settings: ServerSettingsType
  envOverrides: { corsOrigins: boolean; webBaseUrl: boolean }
}

export function ServerSettings() {
  const { token } = useAuth()
  const [state, setState] = useState<SettingsState | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Input states
  const [newCorsOrigin, setNewCorsOrigin] = useState('')
  const [newHost, setNewHost] = useState('')
  const [webBaseUrlInput, setWebBaseUrlInput] = useState('')
  const [isEditingWebBaseUrl, setIsEditingWebBaseUrl] = useState(false)

  const loadSettings = useCallback(async () => {
    if (!token) return

    try {
      setIsLoading(true)
      const data = await relayApi.getServerSettings(token)
      setState(data)
      setWebBaseUrlInput(data.settings.webBaseUrl)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : '설정을 불러오는데 실패했습니다')
    } finally {
      setIsLoading(false)
    }
  }, [token])

  useEffect(() => {
    loadSettings()
  }, [loadSettings])

  const showSuccess = (message: string) => {
    setSuccessMessage(message)
    setTimeout(() => setSuccessMessage(null), 3000)
  }

  const handleAddCorsOrigin = async () => {
    if (!token || !newCorsOrigin.trim()) return

    try {
      setError(null)
      const result = await relayApi.addCorsOrigin(token, newCorsOrigin.trim())
      setState(prev => prev ? { ...prev, settings: result.settings } : null)
      setNewCorsOrigin('')
      showSuccess('CORS 출처가 추가되었습니다')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CORS 출처 추가에 실패했습니다')
    }
  }

  const handleRemoveCorsOrigin = async (origin: string) => {
    if (!token) return

    try {
      setError(null)
      const result = await relayApi.removeCorsOrigin(token, origin)
      setState(prev => prev ? { ...prev, settings: result.settings } : null)
      showSuccess('CORS 출처가 제거되었습니다')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CORS 출처 제거에 실패했습니다')
    }
  }

  const handleAddHost = async () => {
    if (!token || !newHost.trim()) return

    try {
      setError(null)
      const result = await relayApi.addAllowedHost(token, newHost.trim())
      setState(prev => prev ? { ...prev, settings: result.settings } : null)
      setNewHost('')
      showSuccess('허용 호스트가 추가되었습니다')
    } catch (err) {
      setError(err instanceof Error ? err.message : '허용 호스트 추가에 실패했습니다')
    }
  }

  const handleRemoveHost = async (host: string) => {
    if (!token) return

    try {
      setError(null)
      const result = await relayApi.removeAllowedHost(token, host)
      setState(prev => prev ? { ...prev, settings: result.settings } : null)
      showSuccess('허용 호스트가 제거되었습니다')
    } catch (err) {
      setError(err instanceof Error ? err.message : '허용 호스트 제거에 실패했습니다')
    }
  }

  const handleUpdateWebBaseUrl = async () => {
    if (!token || !webBaseUrlInput.trim()) return

    try {
      setError(null)
      const result = await relayApi.updateWebBaseUrl(token, webBaseUrlInput.trim())
      setState(prev => prev ? { ...prev, settings: result.settings } : null)
      setIsEditingWebBaseUrl(false)
      showSuccess(result.message || 'Web 기본 URL이 업데이트되었습니다')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Web 기본 URL 업데이트에 실패했습니다')
    }
  }

  if (isLoading) {
    return (
      <div className="server-settings">
        <div className="settings-loading">
          <div className="loading-spinner" />
          <span>설정 불러오는 중...</span>
        </div>
      </div>
    )
  }

  if (!state) {
    return (
      <div className="server-settings">
        <div className="settings-error">설정을 불러올 수 없습니다</div>
      </div>
    )
  }

  return (
    <div className="server-settings">
      {error && <div className="settings-error-toast">{error}</div>}
      {successMessage && <div className="settings-success-toast">{successMessage}</div>}

      {/* Web Base URL Section */}
      <div className="settings-section">
        <div className="section-header">
          <div className="section-icon web-url">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
          </div>
          <div className="section-title-area">
            <h3>Web 기본 URL</h3>
            <p className="section-description">초대 링크 생성 시 사용되는 기본 URL입니다</p>
          </div>
          {state.envOverrides.webBaseUrl && (
            <span className="env-badge">ENV</span>
          )}
        </div>

        <div className="setting-content">
          {isEditingWebBaseUrl && !state.envOverrides.webBaseUrl ? (
            <div className="url-edit-form">
              <input
                type="url"
                value={webBaseUrlInput}
                onChange={(e) => setWebBaseUrlInput(e.target.value)}
                placeholder="https://example.com"
                className="url-input"
              />
              <div className="url-edit-actions">
                <button className="btn-save" onClick={handleUpdateWebBaseUrl}>저장</button>
                <button className="btn-cancel" onClick={() => {
                  setIsEditingWebBaseUrl(false)
                  setWebBaseUrlInput(state.settings.webBaseUrl)
                }}>취소</button>
              </div>
            </div>
          ) : (
            <div className="url-display">
              <code className="current-url">{state.settings.webBaseUrl}</code>
              {!state.envOverrides.webBaseUrl && (
                <button className="btn-edit" onClick={() => setIsEditingWebBaseUrl(true)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                  수정
                </button>
              )}
            </div>
          )}
          {state.envOverrides.webBaseUrl && (
            <p className="env-notice">환경변수 WEB_BASE_URL로 설정되어 있습니다</p>
          )}
        </div>
      </div>

      {/* CORS Origins Section */}
      <div className="settings-section">
        <div className="section-header">
          <div className="section-icon cors">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
              <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
              <line x1="6" y1="1" x2="6" y2="4" />
              <line x1="10" y1="1" x2="10" y2="4" />
              <line x1="14" y1="1" x2="14" y2="4" />
            </svg>
          </div>
          <div className="section-title-area">
            <h3>CORS 허용 출처</h3>
            <p className="section-description">웹 클라이언트가 API에 접근할 수 있는 도메인 목록</p>
          </div>
          {state.envOverrides.corsOrigins && (
            <span className="env-badge">ENV</span>
          )}
        </div>

        <div className="setting-content">
          <div className="items-list">
            {state.settings.corsOrigins.map((origin) => (
              <div key={origin} className="item-row">
                <code className="item-value">{origin}</code>
                {!state.envOverrides.corsOrigins && (
                  <button
                    className="btn-remove"
                    onClick={() => handleRemoveCorsOrigin(origin)}
                    title="제거"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
          </div>

          {!state.envOverrides.corsOrigins && (
            <div className="add-item-form">
              <input
                type="url"
                value={newCorsOrigin}
                onChange={(e) => setNewCorsOrigin(e.target.value)}
                placeholder="http://example.com:5173"
                onKeyDown={(e) => e.key === 'Enter' && handleAddCorsOrigin()}
              />
              <button className="btn-add" onClick={handleAddCorsOrigin}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                추가
              </button>
            </div>
          )}

          {state.envOverrides.corsOrigins && (
            <p className="env-notice">환경변수 CORS_ORIGINS로 설정되어 있습니다</p>
          )}
        </div>
      </div>

      {/* Allowed Hosts Section */}
      <div className="settings-section">
        <div className="section-header">
          <div className="section-icon hosts">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
          </div>
          <div className="section-title-area">
            <h3>허용 호스트</h3>
            <p className="section-description">Vite 개발 서버에서 허용하는 호스트 이름 (프론트엔드 설정 참고용)</p>
          </div>
        </div>

        <div className="setting-content">
          <div className="items-list">
            {state.settings.allowedHosts.map((host) => (
              <div key={host} className="item-row">
                <code className="item-value">{host}</code>
                <button
                  className="btn-remove"
                  onClick={() => handleRemoveHost(host)}
                  title="제거"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            ))}
          </div>

          <div className="add-item-form">
            <input
              type="text"
              value={newHost}
              onChange={(e) => setNewHost(e.target.value)}
              placeholder="example.com"
              onKeyDown={(e) => e.key === 'Enter' && handleAddHost()}
            />
            <button className="btn-add" onClick={handleAddHost}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              추가
            </button>
          </div>
        </div>
      </div>

      {/* Info Notice */}
      <div className="settings-notice">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4M12 8h.01" />
        </svg>
        <div>
          <strong>참고:</strong> CORS 설정 변경은 서버 재시작 후 완전히 적용됩니다.
          환경변수(ENV)로 설정된 값은 UI에서 수정할 수 없습니다.
        </div>
      </div>
    </div>
  )
}
