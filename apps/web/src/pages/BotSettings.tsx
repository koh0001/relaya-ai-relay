import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBot, BotPersonality } from '../context/BotContext'
import { AvatarUploader } from '../components/AvatarUploader'
import { AvatarDisplay } from '../components/AvatarDisplay'
import { AdminPanel } from '../components/AdminPanel'
import { ProjectSettings } from '../components/ProjectSettings'
import { TeamSettings } from '../components/TeamSettings'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'
import type { Avatar } from '@relaya/shared'
import './BotSettings.css'

interface BotSettingsProps {
  onClose: () => void
}

const COLOR_OPTIONS = [
  { name: '코랄', value: '#ff8a80' },
  { name: '라벤더', value: '#b39ddb' },
  { name: '민트', value: '#80cbc4' },
  { name: '레몬', value: '#ffb74d' },
  { name: '스카이', value: '#64b5f6' },
  { name: '로즈', value: '#f48fb1' },
]

const STYLE_OPTIONS: { id: BotPersonality['style']; name: string; desc: string; greeting: string }[] = [
  { id: 'cute', name: '귀여운', desc: '~말투, 이모지 많이 사용', greeting: '안녕하세용~ 오늘도 좋은 하루 보내세요! 🌸✨' },
  { id: 'friendly', name: '친근한', desc: '편하고 따뜻한 말투', greeting: '안녕! 오늘 뭐 도와줄까? 편하게 말해줘 😊' },
  { id: 'tsundere', name: '츤데레', desc: '쿨한 척 하지만 다정함', greeting: '흥, 뭐야... 도움이 필요한 거야? 어쩔 수 없지...' },
  { id: 'butler', name: '집사', desc: '정중하고 격식있는 말투', greeting: '안녕하십니까, 주인님. 무엇이든 도와드리겠습니다.' },
  { id: 'formal', name: '공식적', desc: '비즈니스 톤, 깔끔함', greeting: '안녕하세요. 무엇을 도와드릴까요?' },
]

export function BotSettings({ onClose }: BotSettingsProps) {
  const navigate = useNavigate()
  const { bot, setBot, availableBots, setCustomBot } = useBot()
  const { isAdmin } = useAuth()
  const { isDark, toggleTheme } = useTheme()

  const [activeTab, setActiveTab] = useState<'bot' | 'teams' | 'projects' | 'admin'>('bot')
  const [mode, setMode] = useState<'preset' | 'custom'>('preset')
  const [customName, setCustomName] = useState(bot.name)
  const [customAvatar, setCustomAvatar] = useState<Avatar>(bot.avatar)
  const [customColor, setCustomColor] = useState(bot.color)
  const [customStyle, setCustomStyle] = useState<BotPersonality['style']>(bot.style)
  const [customGreeting, setCustomGreeting] = useState(bot.greeting)

  const handlePresetSelect = (preset: BotPersonality) => {
    setBot(preset)
    setCustomBot(null)
    onClose()
  }

  const handleStyleChange = (styleId: BotPersonality['style']) => {
    setCustomStyle(styleId)
    // 스타일 변경 시 해당 스타일의 기본 인사말로 변경
    const styleOption = STYLE_OPTIONS.find(s => s.id === styleId)
    if (styleOption) {
      setCustomGreeting(styleOption.greeting)
    }
  }

  const handleCustomSave = () => {
    const custom: BotPersonality = {
      id: 'custom',
      name: customName,
      avatar: customAvatar,
      color: customColor,
      greeting: customGreeting,
      style: customStyle
    }
    setCustomBot(custom)
    onClose()
  }

  return (
    <div className="settings-page">
      <header className="settings-header">
        <button className="back-btn" onClick={onClose}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </button>
        <h1>설정</h1>
        <button className="theme-toggle-btn" onClick={toggleTheme} title={isDark ? '라이트 모드' : '다크 모드'}>
          {isDark ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>
      </header>

      {/* Tab Navigation */}
      <div className="settings-tabs">
        <button
          className={`settings-tab ${activeTab === 'bot' ? 'active' : ''}`}
          onClick={() => setActiveTab('bot')}
        >
          봇 설정
        </button>
        <button
          className={`settings-tab ${activeTab === 'teams' ? 'active' : ''}`}
          onClick={() => setActiveTab('teams')}
        >
          팀
        </button>
        {isAdmin && (
          <>
            <button
              className={`settings-tab ${activeTab === 'projects' ? 'active' : ''}`}
              onClick={() => setActiveTab('projects')}
            >
              프로젝트
            </button>
            <button
              className={`settings-tab ${activeTab === 'admin' ? 'active' : ''}`}
              onClick={() => setActiveTab('admin')}
            >
              관리자
            </button>
          </>
        )}
      </div>

      <div className="settings-content">
        {activeTab === 'admin' ? (
          <div className="admin-tab-content">
            <div className="dashboard-link-section">
              <button
                className="dashboard-link-btn"
                onClick={() => navigate('/dashboard')}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="7" height="7" />
                  <rect x="14" y="3" width="7" height="7" />
                  <rect x="14" y="14" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" />
                </svg>
                관리자 대시보드 열기
              </button>
              <p className="dashboard-link-hint">
                통합 대시보드에서 모든 관리 기능을 한눈에 확인하세요
              </p>
            </div>
            <AdminPanel />
          </div>
        ) : activeTab === 'projects' ? (
          <ProjectSettings />
        ) : activeTab === 'teams' ? (
          <TeamSettings />
        ) : (
          <>
            {/* Mode Toggle */}
            <div className="mode-toggle">
              <button
                className={`mode-btn ${mode === 'preset' ? 'active' : ''}`}
                onClick={() => setMode('preset')}
              >
                프리셋 선택
              </button>
              <button
                className={`mode-btn ${mode === 'custom' ? 'active' : ''}`}
                onClick={() => setMode('custom')}
              >
                직접 만들기
              </button>
            </div>

            {mode === 'preset' ? (
              /* Preset Selection */
              <div className="preset-list">
                {availableBots.map((preset) => (
                  <button
                    key={preset.id}
                    className={`preset-card ${bot.id === preset.id ? 'selected' : ''}`}
                    onClick={() => handlePresetSelect(preset)}
                  >
                    <div className="preset-avatar">
                      <AvatarDisplay avatar={preset.avatar} size="md" color={preset.color} />
                    </div>
                    <div className="preset-info">
                      <span className="preset-name">{preset.name}</span>
                      <span className="preset-style">
                        {STYLE_OPTIONS.find(s => s.id === preset.style)?.name}
                      </span>
                    </div>
                    <div className="preset-greeting">{preset.greeting}</div>
                    {bot.id === preset.id && (
                      <div className="selected-badge">v</div>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              /* Custom Bot Builder */
              <div className="custom-builder">
                {/* Name */}
                <div className="setting-group">
                  <label className="setting-label">봇 이름</label>
                  <input
                    type="text"
                    className="setting-input"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="봇의 이름을 입력하세요"
                    maxLength={10}
                  />
                </div>

                {/* Avatar */}
                <div className="setting-group">
                  <label className="setting-label">아바타</label>
                  <AvatarUploader
                    value={customAvatar}
                    onChange={setCustomAvatar}
                    color={customColor}
                  />
                </div>

                {/* Color */}
                <div className="setting-group">
                  <label className="setting-label">테마 색상</label>
                  <div className="color-grid">
                    {COLOR_OPTIONS.map((color) => (
                      <button
                        key={color.value}
                        className={`color-option ${customColor === color.value ? 'selected' : ''}`}
                        style={{ background: color.value }}
                        onClick={() => setCustomColor(color.value)}
                        title={color.name}
                      >
                        {customColor === color.value && 'v'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Style */}
                <div className="setting-group">
                  <label className="setting-label">말투 스타일</label>
                  <div className="style-list">
                    {STYLE_OPTIONS.map((style) => (
                      <button
                        key={style.id}
                        className={`style-option ${customStyle === style.id ? 'selected' : ''}`}
                        onClick={() => handleStyleChange(style.id)}
                      >
                        <span className="style-name">{style.name}</span>
                        <span className="style-desc">{style.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Greeting */}
                <div className="setting-group">
                  <label className="setting-label">인사말</label>
                  <textarea
                    className="setting-textarea"
                    value={customGreeting}
                    onChange={(e) => setCustomGreeting(e.target.value)}
                    placeholder="첫 인사말을 입력하세요"
                    rows={2}
                    maxLength={100}
                  />
                </div>

                {/* Preview */}
                <div className="preview-section">
                  <label className="setting-label">미리보기</label>
                  <div className="preview-bubble">
                    <div className="preview-avatar">
                      <AvatarDisplay avatar={customAvatar} size="lg" color={customColor} />
                    </div>
                    <div className="preview-content">
                      <div className="preview-header">
                        <span className="preview-name">{customName || '이름 없음'}</span>
                        <span className="preview-style" style={{ color: customColor }}>
                          {STYLE_OPTIONS.find(s => s.id === customStyle)?.name}
                        </span>
                      </div>
                      <div className="preview-message" style={{ borderColor: `${customColor}30` }}>
                        {customGreeting || '인사말을 입력하세요'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Save Button */}
                <button
                  className="save-btn"
                  onClick={handleCustomSave}
                  disabled={!customName.trim()}
                >
                  저장하기
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
