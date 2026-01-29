import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { relayApi } from '../api'
import { useAuth } from '../hooks/useAuth'
import './JoinPage.css'

export function JoinPage() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const { login, isAuthenticated } = useAuth()

  const [nickname, setNickname] = useState('')
  const [isValidating, setIsValidating] = useState(true)
  const [isValid, setIsValid] = useState(false)
  const [expiresAt, setExpiresAt] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/')
    }
  }, [isAuthenticated, navigate])

  // Validate invite code
  useEffect(() => {
    if (!code) {
      setIsValidating(false)
      setError('초대 코드가 없습니다')
      return
    }

    const validate = async () => {
      try {
        const result = await relayApi.validateInvite(code)
        setIsValid(result.valid)
        setExpiresAt(result.expiresAt ?? null)
        if (!result.valid) {
          // Handle specific error types
          if (result.error === 'network_error' || result.error === 'connection_error') {
            setError('서버에 연결할 수 없습니다. 네트워크 연결을 확인해주세요.')
          } else if (result.error === 'setup_required') {
            setError('서버 설정이 완료되지 않았습니다. 관리자에게 문의해주세요.')
          } else {
            setError('유효하지 않거나 만료된 초대 링크입니다')
          }
        }
      } catch (err) {
        console.error('Invite validation error:', err)
        setError('초대 링크를 확인하는 중 오류가 발생했습니다. 네트워크 연결을 확인해주세요.')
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
