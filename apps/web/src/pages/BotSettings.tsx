import { useState } from 'react'
import { useBot, BotPersonality } from '../context/BotContext'
import './BotSettings.css'

interface BotSettingsProps {
  onClose: () => void
}

const AVATAR_OPTIONS = [
  '🐱', '🐰', '🐻', '🦊', '🐼',
  '🌙', '⭐', '🌸', '🍃', '🌻',
  '🎀', '💫', '🦋', '🍰', '🧁',
  '🎩', '👑', '🎭', '🤖', '👻'
]

const COLOR_OPTIONS = [
  { name: '코랄', value: '#ff8a80' },
  { name: '라벤더', value: '#b39ddb' },
  { name: '민트', value: '#80cbc4' },
  { name: '레몬', value: '#ffb74d' },
  { name: '스카이', value: '#64b5f6' },
  { name: '로즈', value: '#f48fb1' },
]

const STYLE_OPTIONS: { id: BotPersonality['style']; name: string; desc: string }[] = [
  { id: 'cute', name: '귀여운', desc: '~말투, 이모지 많이 사용 💕' },
  { id: 'friendly', name: '친근한', desc: '편하고 따뜻한 말투 😊' },
  { id: 'tsundere', name: '츤데레', desc: '쿨한 척 하지만 다정함' },
  { id: 'butler', name: '집사', desc: '정중하고 격식있는 말투' },
  { id: 'formal', name: '공식적', desc: '비즈니스 톤, 깔끔함' },
]

export function BotSettings({ onClose }: BotSettingsProps) {
  const { bot, setBot, availableBots, setCustomBot } = useBot()

  const [mode, setMode] = useState<'preset' | 'custom'>('preset')
  const [customName, setCustomName] = useState(bot.name)
  const [customAvatar, setCustomAvatar] = useState(bot.avatar)
  const [customColor, setCustomColor] = useState(bot.color)
  const [customStyle, setCustomStyle] = useState<BotPersonality['style']>(bot.style)
  const [customGreeting, setCustomGreeting] = useState(bot.greeting)

  const handlePresetSelect = (preset: BotPersonality) => {
    setBot(preset)
    setCustomBot(null)
    onClose()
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
        <h1>봇 설정</h1>
        <div style={{ width: 44 }} />
      </header>

      <div className="settings-content">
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
                <div
                  className="preset-avatar"
                  style={{ background: `${preset.color}20` }}
                >
                  <span>{preset.avatar}</span>
                </div>
                <div className="preset-info">
                  <span className="preset-name">{preset.name}</span>
                  <span className="preset-style">
                    {STYLE_OPTIONS.find(s => s.id === preset.style)?.name}
                  </span>
                </div>
                <div className="preset-greeting">{preset.greeting}</div>
                {bot.id === preset.id && (
                  <div className="selected-badge">✓</div>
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
              <div className="avatar-grid">
                {AVATAR_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    className={`avatar-option ${customAvatar === emoji ? 'selected' : ''}`}
                    onClick={() => setCustomAvatar(emoji)}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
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
                    {customColor === color.value && '✓'}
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
                    onClick={() => setCustomStyle(style.id)}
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
                <div
                  className="preview-avatar"
                  style={{ background: `${customColor}20` }}
                >
                  {customAvatar}
                </div>
                <div className="preview-content">
                  <span className="preview-name">{customName || '이름 없음'}</span>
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
              저장하기 ✨
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
