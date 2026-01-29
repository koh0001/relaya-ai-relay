import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { relayApi, getApiBaseUrl } from '../api'
import { useAuth } from '../hooks/useAuth'
import './JoinPage.css'

interface ErrorDetails {
  message: string
  code?: string
  apiUrl: string
  currentUrl: string
  timestamp: string
  userAgent: string
  inviteCode: string
}

export function JoinPage() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const { login, isAuthenticated } = useAuth()

  const [nickname, setNickname] = useState('')
  const [isValidating, setIsValidating] = useState(true)
  const [isValid, setIsValid] = useState(false)
  const [expiresAt, setExpiresAt] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [errorDetails, setErrorDetails] = useState<ErrorDetails | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [copied, setCopied] = useState(false)

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/')
    }
  }, [isAuthenticated, navigate])

  const createErrorDetails = (message: string, errorCode?: string): ErrorDetails => ({
    message,
    code: errorCode,
    apiUrl: getApiBaseUrl(),
    currentUrl: window.location.href,
    timestamp: new Date().toISOString(),
    userAgent: navigator.userAgent,
    inviteCode: code || 'N/A',
  })

  // HTTP 사이트에서도 작동하는 클립보드 복사 함수
  const copyToClipboard = async (text: string): Promise<boolean> => {
    // 1. Modern Clipboard API 시도 (HTTPS 필요)
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch {
        // fallback으로 진행
      }
    }

    // 2. Legacy fallback (HTTP에서도 작동)
    try {
      const textArea = document.createElement('textarea')
      textArea.value = text
      textArea.style.position = 'fixed'
      textArea.style.left = '-9999px'
      textArea.style.top = '-9999px'
      document.body.appendChild(textArea)
      textArea.focus()
      textArea.select()
      const success = document.execCommand('copy')
      document.body.removeChild(textArea)
      return success
    } catch {
      return false
    }
  }

  const copyErrorLog = async () => {
    if (!errorDetails) return
    const logText = `Relaya 초대 링크 오류 로그
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
오류 메시지: ${errorDetails.message}
오류 코드: ${errorDetails.code || 'N/A'}
API 서버 URL: ${errorDetails.apiUrl}
현재 페이지 URL: ${errorDetails.currentUrl}
초대 코드: ${errorDetails.inviteCode}
발생 시간: ${errorDetails.timestamp}
브라우저: ${errorDetails.userAgent}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`

    const success = await copyToClipboard(logText)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } else {
      // 복사 실패 시 alert으로 표시
      alert('복사에 실패했습니다. 아래 내용을 직접 복사해주세요:\n\n' + logText)
    }
  }

  // Validate invite code
  useEffect(() => {
    if (!code) {
      setIsValidating(false)
      const errMsg = '초대 코드가 없습니다'
      setError(errMsg)
      setErrorDetails(createErrorDetails(errMsg, 'NO_CODE'))
      return
    }

    const validate = async () => {
      try {
        const result = await relayApi.validateInvite(code)
        setIsValid(result.valid)
        setExpiresAt(result.expiresAt ?? null)
        if (!result.valid) {
          // Handle specific error types
          let errMsg: string
          if (result.error === 'network_error' || result.error === 'connection_error') {
            errMsg = '서버에 연결할 수 없습니다. 네트워크 연결을 확인해주세요.'
          } else if (result.error === 'setup_required') {
            errMsg = '서버 설정이 완료되지 않았습니다. 관리자에게 문의해주세요.'
          } else {
            errMsg = '유효하지 않거나 만료된 초대 링크입니다'
          }
          setError(errMsg)
          setErrorDetails(createErrorDetails(errMsg, result.error))
        }
      } catch (err) {
        console.error('Invite validation error:', err)
        const errMsg = '초대 링크를 확인하는 중 오류가 발생했습니다. 네트워크 연결을 확인해주세요.'
        setError(errMsg)
        setErrorDetails(createErrorDetails(
          errMsg,
          err instanceof Error ? err.message : 'UNKNOWN_ERROR'
        ))
      } finally {
        setIsValidating(false)
      }
    }

    validate()
  }, [code])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code || !nickname.trim()) return

    setIsSubmitting(true)
    setError(null)

    try {
      const result = await relayApi.joinWithInvite(code, nickname.trim())
      login(result.token)
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : '가입에 실패했습니다')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isValidating) {
    return (
      <div className="join-page">
        <div className="join-card">
          <div className="loading">초대 링크 확인 중...</div>
        </div>
      </div>
    )
  }

  if (!isValid) {
    return (
      <div className="join-page">
        <div className="join-card">
          <h1>초대 링크 오류</h1>
          <p className="error-message">{error}</p>
          <p className="hint">관리자에게 새로운 초대 링크를 요청해주세요.</p>

          {errorDetails && (
            <div className="error-details">
              <div className="error-details-header">
                <span className="error-details-title">오류 상세 정보</span>
                <button
                  type="button"
                  className="copy-error-btn"
                  onClick={copyErrorLog}
                >
                  {copied ? '✓ 복사됨' : '📋 오류 로그 복사'}
                </button>
              </div>
              <div className="error-details-content">
                <div className="error-detail-row">
                  <span className="error-detail-label">API 서버:</span>
                  <span className="error-detail-value">{errorDetails.apiUrl}</span>
                </div>
                <div className="error-detail-row">
                  <span className="error-detail-label">오류 코드:</span>
                  <span className="error-detail-value">{errorDetails.code || 'N/A'}</span>
                </div>
                <div className="error-detail-row">
                  <span className="error-detail-label">발생 시간:</span>
                  <span className="error-detail-value">
                    {new Date(errorDetails.timestamp).toLocaleString('ko-KR')}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="join-page">
      <div className="join-card">
        <h1>팀에 참여하기</h1>

        {expiresAt && (
          <p className="expires-info">
            이 초대 링크는 {new Date(expiresAt).toLocaleDateString('ko-KR')}까지 유효합니다
          </p>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="nickname">닉네임</label>
            <input
              id="nickname"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="닉네임을 입력하세요"
              minLength={2}
              maxLength={20}
              required
              disabled={isSubmitting}
            />
            <p className="hint">2-20자, 이모지 사용 가능</p>
          </div>

          {error && <p className="error-message">{error}</p>}

          <button type="submit" disabled={isSubmitting || nickname.trim().length < 2}>
            {isSubmitting ? '참여 중...' : '참여하기'}
          </button>
        </form>
      </div>
    </div>
  )
}
