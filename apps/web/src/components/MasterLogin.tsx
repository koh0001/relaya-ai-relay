import { useState, useEffect } from 'react'
import { relayApi } from '../api'
import './MasterLogin.css'

interface MasterLoginProps {
  onLogin: (token: string, role: string) => void
}

export function MasterLogin({ onLogin }: MasterLoginProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'waiting' | 'change-password'>('login')
  const [hasMaster, setHasMaster] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Login form
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  // Register form / Change password form
  const [nickname, setNickname] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // Change password form
  const [currentUsername, setCurrentUsername] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newUsername, setNewUsername] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newNickname, setNewNickname] = useState('')

  useEffect(() => {
    relayApi.getMasterStatus().then((status) => {
      setHasMaster(status.hasMaster)
      if (status.hasMaster) {
        setMode('login')
      } else if (status.canSetup) {
        setMode('register')
      } else {
        setMode('waiting')
      }
    })
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const response = await relayApi.loginMaster(username, password)

      // 기본 계정이면 비밀번호 변경 필요
      if (response.mustChangePassword) {
        setCurrentUsername(response.currentUsername || username)
        setCurrentPassword(password)
        setNewUsername('')
        setNewPassword('')
        setNewNickname('')
        setConfirmPassword('')
        setMode('change-password')
        return
      }

      onLogin(response.token, response.role)
    } catch (err) {
      setError(err instanceof Error ? err.message : '로그인에 실패했습니다')
    } finally {
      setLoading(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (newPassword !== confirmPassword) {
      setError('새 비밀번호가 일치하지 않습니다')
      return
    }

    if (newPassword.length < 8) {
      setError('비밀번호는 8자 이상이어야 합니다')
      return
    }

    if (newUsername.length < 4) {
      setError('아이디는 4자 이상이어야 합니다')
      return
    }

    setLoading(true)

    try {
      const response = await relayApi.changeMasterPassword(
        currentUsername,
        currentPassword,
        newUsername,
        newPassword,
        newNickname || undefined
      )
      onLogin(response.token, response.role)
    } catch (err) {
      setError(err instanceof Error ? err.message : '비밀번호 변경에 실패했습니다')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError('비밀번호가 일치하지 않습니다')
      return
    }

    if (password.length < 8) {
      setError('비밀번호는 8자 이상이어야 합니다')
      return
    }

    if (username.length < 4) {
      setError('아이디는 4자 이상이어야 합니다')
      return
    }

    setLoading(true)

    try {
      const response = await relayApi.registerMaster(username, password, nickname)
      onLogin(response.token, response.role)
    } catch (err) {
      setError(err instanceof Error ? err.message : '등록에 실패했습니다')
    } finally {
      setLoading(false)
    }
  }

  if (hasMaster === null) {
    return (
      <div className="master-login">
        <div className="master-login-loading">로딩 중...</div>
      </div>
    )
  }

  // Show waiting message for external users when no master exists
  if (mode === 'waiting') {
    return (
      <div className="master-login">
        <div className="master-login-card">
          <div className="master-login-header">
            <h1>Relaya</h1>
            <p>서버 설정 대기 중</p>
          </div>
          <div className="master-login-waiting">
            <p className="waiting-icon">🔒</p>
            <p>관리자 설정이 필요합니다.</p>
            <p className="waiting-hint">서버 관리자가 로컬에서 마스터 계정을 생성할 때까지 기다려주세요.</p>
            <button
              className="refresh-btn"
              onClick={() => window.location.reload()}
            >
              새로고침
            </button>
          </div>
        </div>
      </div>
    )
  }

  // 비밀번호 변경 필수 화면
  if (mode === 'change-password') {
    return (
      <div className="master-login">
        <div className="master-login-card">
          <div className="master-login-header">
            <h1>Relaya</h1>
            <p>🔐 보안 설정 필요</p>
          </div>

          <div className="change-password-notice">
            <p>⚠️ 기본 계정으로 로그인되었습니다.</p>
            <p>보안을 위해 <strong>반드시</strong> 새 계정 정보로 변경해주세요.</p>
          </div>

          {error && <div className="master-login-error">{error}</div>}

          <form onSubmit={handleChangePassword} className="master-login-form">
            <div className="form-group">
              <label htmlFor="new-username">새 아이디</label>
              <input
                id="new-username"
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="4자 이상의 새 아이디"
                required
                minLength={4}
                maxLength={30}
                autoComplete="username"
              />
            </div>

            <div className="form-group">
              <label htmlFor="new-nickname">닉네임 (선택)</label>
              <input
                id="new-nickname"
                type="text"
                value={newNickname}
                onChange={(e) => setNewNickname(e.target.value)}
                placeholder="표시될 이름"
                maxLength={20}
              />
            </div>

            <div className="form-group">
              <label htmlFor="new-password">새 비밀번호</label>
              <input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="8자 이상의 새 비밀번호"
                required
                minLength={8}
                autoComplete="new-password"
              />
            </div>

            <div className="form-group">
              <label htmlFor="confirm-new-password">새 비밀번호 확인</label>
              <input
                id="confirm-new-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="새 비밀번호 재입력"
                required
                autoComplete="new-password"
              />
            </div>

            <button type="submit" className="login-btn change-btn" disabled={loading}>
              {loading ? '변경 중...' : '계정 정보 변경'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="master-login">
      <div className="master-login-card">
        <div className="master-login-header">
          <h1>Relaya</h1>
          <p>{mode === 'login' ? '마스터 로그인' : '첫 번째 관리자 계정 생성'}</p>
        </div>

        {error && <div className="master-login-error">{error}</div>}

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="master-login-form">
            <div className="form-group">
              <label htmlFor="username">아이디</label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="아이디를 입력하세요"
                required
                autoComplete="username"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">비밀번호</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호를 입력하세요"
                required
                autoComplete="current-password"
              />
            </div>

            <button type="submit" className="login-btn" disabled={loading}>
              {loading ? '로그인 중...' : '로그인'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="master-login-form">
            <p className="register-notice">
              처음 접속하셨군요! 관리자 계정을 생성해주세요.
            </p>

            <div className="form-group">
              <label htmlFor="reg-username">아이디</label>
              <input
                id="reg-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="4자 이상"
                required
                minLength={4}
                maxLength={30}
                autoComplete="username"
              />
            </div>

            <div className="form-group">
              <label htmlFor="nickname">닉네임</label>
              <input
                id="nickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="표시될 이름"
                required
                maxLength={20}
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-password">비밀번호</label>
              <input
                id="reg-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8자 이상"
                required
                minLength={8}
                autoComplete="new-password"
              />
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">비밀번호 확인</label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="비밀번호 재입력"
                required
                autoComplete="new-password"
              />
            </div>

            <button type="submit" className="login-btn" disabled={loading}>
              {loading ? '생성 중...' : '계정 생성'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
