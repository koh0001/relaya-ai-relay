import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { relayApi } from '../api'
import { useAuth } from '../hooks/useAuth'
import { useI18n } from '../hooks/useI18n'
import { useSetupStatus } from '../App'
import './SetupPage.css'

type Step = 'admin' | 'team' | 'complete'

const STEPS: Step[] = ['admin', 'team', 'complete']

export function SetupPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { locale, setLocale, t } = useI18n()
  const { recheckSetup } = useSetupStatus()

  const [currentStep, setCurrentStep] = useState<Step>('admin')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Step 1 - Admin Setup
  const [setupKey, setSetupKey] = useState('')
  const [nickname, setNickname] = useState('')

  // Step 2 - Team Setup
  const [teamName, setTeamName] = useState('')
  const [apiKey, setApiKey] = useState('')

  // Step 3 - Complete
  const [inviteLink, setInviteLink] = useState('')
  const [copied, setCopied] = useState(false)

  // Store token after admin registration
  const [authToken, setAuthToken] = useState<string | null>(null)

  const currentStepIndex = STEPS.indexOf(currentStep)

  // Validate nickname (2-12 chars)
  const isNicknameValid = nickname.trim().length >= 2 && nickname.trim().length <= 12

  // Validate team name (2-30 chars)
  const isTeamNameValid = teamName.trim().length >= 2 && teamName.trim().length <= 30

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!setupKey.trim()) {
      setError(t('error.setupKey.required'))
      return
    }

    if (!isNicknameValid) {
      setError(t('error.nickname.length'))
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const result = await relayApi.setupAdmin(setupKey.trim(), nickname.trim())
      setAuthToken(result.token)
      setCurrentStep('team')
    } catch (err) {
      if (err instanceof Error) {
        if (err.message.includes('invalid') || err.message.includes('Invalid')) {
          setError(t('error.setupKey.invalid'))
        } else {
          setError(err.message)
        }
      } else {
        setError(t('error.generic'))
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleTeamSubmit = async (e: React.FormEvent, skip = false) => {
    e.preventDefault()

    if (!skip && !isTeamNameValid) {
      setError(t('error.teamName.length'))
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      // Save team configuration if not skipping
      if (!skip && authToken) {
        // Save team name (could be expanded to save to config)
        // For now, save API key if provided
        if (apiKey.trim()) {
          await relayApi.saveAIConfig(authToken, apiKey.trim())
        }
      }

      // Create first invite link
      if (authToken) {
        const inviteResult = await relayApi.createInvite(authToken, 7, 10)
        const baseUrl = window.location.origin
        setInviteLink(`${baseUrl}/join/${inviteResult.code}`)
      }

      setCurrentStep('complete')
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError(t('error.generic'))
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea')
      textArea.value = inviteLink
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleStartChatting = async () => {
    if (authToken) {
      login(authToken)
    }
    // Recheck setup status to update the context before navigating
    await recheckSetup()
    navigate('/')
  }

  const renderStepIndicator = () => (
    <div className="setup-steps">
      {STEPS.map((step, index) => (
        <div
          key={step}
          className={`setup-step ${index <= currentStepIndex ? 'active' : ''} ${
            index < currentStepIndex ? 'completed' : ''
          }`}
        >
          <div className="step-number">{index + 1}</div>
          <span className="step-label">{t(`setup.step.${step}`)}</span>
        </div>
      ))}
    </div>
  )

  const renderLanguageSelector = () => (
    <div className="language-selector">
      <button
        type="button"
        className={`lang-btn ${locale === 'ko' ? 'active' : ''}`}
        onClick={() => setLocale('ko')}
      >
        한국어
      </button>
      <button
        type="button"
        className={`lang-btn ${locale === 'en' ? 'active' : ''}`}
        onClick={() => setLocale('en')}
      >
        English
      </button>
    </div>
  )

  const renderAdminStep = () => (
    <form className="setup-form" onSubmit={handleAdminSubmit}>
      <div className="setup-header">
        <h1>{t('setup.admin.title')}</h1>
        <p className="subtitle">{t('setup.admin.subtitle')}</p>
      </div>

      <div className="form-section">
        <label className="form-label">{t('setup.admin.language')}</label>
        {renderLanguageSelector()}
      </div>

      <div className="form-group">
        <label htmlFor="setupKey">{t('setup.admin.setupKey')}</label>
        <input
          id="setupKey"
          type="text"
          value={setupKey}
          onChange={(e) => setSetupKey(e.target.value)}
          placeholder={t('setup.admin.setupKey.placeholder')}
          disabled={isLoading}
          autoFocus
        />
        <p className="hint">{t('setup.admin.setupKey.hint')}</p>
      </div>

      <div className="form-group">
        <label htmlFor="nickname">{t('setup.admin.nickname')}</label>
        <input
          id="nickname"
          type="text"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder={t('setup.admin.nickname.placeholder')}
          minLength={2}
          maxLength={12}
          disabled={isLoading}
        />
        <p className="hint">{t('setup.admin.nickname.hint')}</p>
      </div>

      {error && <p className="error-message">{error}</p>}

      <button
        type="submit"
        className="btn-primary"
        disabled={isLoading || !setupKey.trim() || !isNicknameValid}
      >
        {isLoading ? t('setup.admin.validating') : t('setup.admin.next')}
      </button>
    </form>
  )

  const renderTeamStep = () => (
    <form className="setup-form" onSubmit={(e) => handleTeamSubmit(e, false)}>
      <div className="setup-header">
        <h1>{t('setup.team.title')}</h1>
        <p className="subtitle">{t('setup.team.subtitle')}</p>
      </div>

      <div className="form-group">
        <label htmlFor="teamName">{t('setup.team.name')}</label>
        <input
          id="teamName"
          type="text"
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          placeholder={t('setup.team.name.placeholder')}
          minLength={2}
          maxLength={30}
          disabled={isLoading}
          autoFocus
        />
        <p className="hint">{t('setup.team.name.hint')}</p>
      </div>

      <div className="form-group">
        <label htmlFor="apiKey">{t('setup.team.apiKey')}</label>
        <input
          id="apiKey"
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder={t('setup.team.apiKey.placeholder')}
          disabled={isLoading}
        />
        <p className="hint">{t('setup.team.apiKey.hint')}</p>
      </div>

      {error && <p className="error-message">{error}</p>}

      <div className="button-group">
        <button
          type="button"
          className="btn-secondary"
          onClick={(e) => handleTeamSubmit(e, true)}
          disabled={isLoading}
        >
          {t('setup.team.skip')}
        </button>
        <button
          type="submit"
          className="btn-primary"
          disabled={isLoading || !isTeamNameValid}
        >
          {isLoading ? t('setup.team.saving') : t('setup.team.next')}
        </button>
      </div>
    </form>
  )

  const renderCompleteStep = () => (
    <div className="setup-form setup-complete">
      <div className="setup-header">
        <div className="confetti-icon">
          <span className="sparkle sparkle-1"></span>
          <span className="sparkle sparkle-2"></span>
          <span className="sparkle sparkle-3"></span>
          <span className="check-icon">&#10003;</span>
        </div>
        <h1>{t('setup.complete.title')}</h1>
        <p className="subtitle">{t('setup.complete.subtitle')}</p>
      </div>

      <div className="invite-section">
        <label>{t('setup.complete.inviteTitle')}</label>
        <div className="invite-link-box">
          <input
            type="text"
            value={inviteLink}
            readOnly
            onClick={(e) => (e.target as HTMLInputElement).select()}
          />
          <button
            type="button"
            className="btn-copy"
            onClick={handleCopyInvite}
          >
            {copied ? t('setup.complete.copied') : t('setup.complete.copy')}
          </button>
        </div>
        <p className="hint">{t('setup.complete.inviteHint')}</p>
      </div>

      <button
        type="button"
        className="btn-primary btn-start"
        onClick={handleStartChatting}
      >
        {t('setup.complete.start')}
      </button>
    </div>
  )

  return (
    <div className="setup-page">
      <div className="setup-card">
        {renderStepIndicator()}

        {currentStep === 'admin' && renderAdminStep()}
        {currentStep === 'team' && renderTeamStep()}
        {currentStep === 'complete' && renderCompleteStep()}
      </div>
    </div>
  )
}
