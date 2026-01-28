import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { relayApi } from '../api'
import { useAuth } from '../hooks/useAuth'
import './JoinPage.css' // Reuse JoinPage styles

export function AdminRegisterPage() {
  const navigate = useNavigate()
  const { login, isAuthenticated, isAdmin } = useAuth()

  const [apiKey, setApiKey] = useState('')
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Redirect if already authenticated as admin
  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      navigate('/')
    }
  }, [isAuthenticated, isAdmin, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!apiKey.trim() || !nickname.trim()) return

    setIsSubmitting(true)
    setError(null)

    try {
      const result = await relayApi.registerAdmin(apiKey.trim(), nickname.trim())
      login(result.token)
      navigate('/')
    } catch (err) {
      if (err instanceof Error && err.message === 'invalid_api_key') {
        setError('잘못된 API 키입니다')
      } else {
        setError(err instanceof Error ? err.message : '등록에 실패했습니다')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="join-page">
      <div className="join-card">
        <h1>관리자 등록</h1>
        <p className="expires-info">관리자 API 키를 입력하여 등록하세요</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="apiKey">API 키</label>
            <input
              id="apiKey"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="관리자 API 키"
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="form-group">
            <label htmlFor="nickname">닉네임</label>
            <input
              id="nickname"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="관리자 닉네임"
              minLength={2}
              maxLength={20}
              required
              disabled={isSubmitting}
            />
            <p className="hint">2-20자, 이모지 사용 가능</p>
          </div>

          {error && <p className="error-message">{error}</p>}

          <button
            type="submit"
            disabled={isSubmitting || !apiKey.trim() || nickname.trim().length < 2}
          >
            {isSubmitting ? '등록 중...' : '관리자로 등록'}
          </button>
        </form>
      </div>
    </div>
  )
}
