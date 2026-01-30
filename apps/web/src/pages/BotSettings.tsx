import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBot, BotPersonality } from '../context/BotContext'
import { AvatarUploader } from '../components/AvatarUploader'
import { AvatarDisplay } from '../components/AvatarDisplay'
import { TeamSettings } from '../components/TeamSettings'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'
import { languages } from '../i18n/config'
import type { Avatar } from '@relaya/shared'
import './BotSettings.css'

interface BotSettingsProps {
  onClose: () => void
}

const COLOR_OPTIONS = [
  { key: 'coral', value: '#ff8a80' },
  { key: 'lavender', value: '#b39ddb' },
  { key: 'mint', value: '#80cbc4' },
  { key: 'lemon', value: '#ffb74d' },
  { key: 'sky', value: '#64b5f6' },
  { key: 'rose', value: '#f48fb1' },
]

const STYLE_OPTIONS: { id: BotPersonality['style']; key: string }[] = [
  { id: 'cute', key: 'cute' },
  { id: 'friendly', key: 'friendly' },
  { id: 'tsundere', key: 'tsundere' },
  { id: 'butler', key: 'butler' },
  { id: 'formal', key: 'formal' },
]

export function BotSettings({ onClose }: BotSettingsProps) {
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { bot, setBot, availableBots, setCustomBot } = useBot()
  const { isAdmin } = useAuth()
  const { isDark, toggleTheme } = useTheme()

  const [activeTab, setActiveTab] = useState<'bot' | 'teams'>('bot')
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
    setCustomGreeting(t(`bot.greetings.${styleId}`))
  }

  const handleLanguageChange = (langCode: string) => {
    i18n.changeLanguage(langCode)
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
        <button className="back-btn" onClick={onClose} aria-label={t('common.back')}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </button>
        <h1>{t('settings.title')}</h1>
        <div className="header-actions">
          {isAdmin && (
            <button
              className="dashboard-btn"
              onClick={() => navigate('/dashboard')}
              title={t('admin.dashboard')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
              </svg>
            </button>
          )}
          <button className="theme-toggle-btn" onClick={toggleTheme} title={isDark ? t('settings.lightMode') : t('settings.darkMode')}>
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
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="settings-tabs">
        <button
          className={`settings-tab ${activeTab === 'bot' ? 'active' : ''}`}
          onClick={() => setActiveTab('bot')}
        >
          {t('settings.bot')}
        </button>
        <button
          className={`settings-tab ${activeTab === 'teams' ? 'active' : ''}`}
          onClick={() => setActiveTab('teams')}
        >
          {t('settings.team')}
        </button>
      </div>

      <div className="settings-content">
        {activeTab === 'teams' ? (
          <TeamSettings />
        ) : (
          <>
            {/* Language Selector */}
            <div className="setting-group language-selector">
              <label className="setting-label">{t('settings.language')}</label>
              <div className="language-grid">
                {languages.map((lang) => (
                  <button
                    key={lang.code}
                    className={`language-option ${i18n.language === lang.code ? 'selected' : ''}`}
                    onClick={() => handleLanguageChange(lang.code)}
                  >
                    <span className="language-flag">{lang.flag}</span>
                    <span className="language-name">{lang.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Mode Toggle */}
            <div className="mode-toggle">
              <button
                className={`mode-btn ${mode === 'preset' ? 'active' : ''}`}
                onClick={() => setMode('preset')}
              >
                {t('settings.preset')}
              </button>
              <button
                className={`mode-btn ${mode === 'custom' ? 'active' : ''}`}
                onClick={() => setMode('custom')}
              >
                {t('settings.custom')}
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
                        {t(`bot.styles.${preset.style}`)}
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
                  <label className="setting-label">{t('bot.name')}</label>
                  <input
                    type="text"
                    className="setting-input"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={t('bot.namePlaceholder')}
                    maxLength={10}
                  />
                </div>

                {/* Avatar */}
                <div className="setting-group">
                  <label className="setting-label">{t('bot.avatar')}</label>
                  <AvatarUploader
                    value={customAvatar}
                    onChange={setCustomAvatar}
                    color={customColor}
                  />
                </div>

                {/* Color */}
                <div className="setting-group">
                  <label className="setting-label">{t('bot.color')}</label>
                  <div className="color-grid">
                    {COLOR_OPTIONS.map((color) => (
                      <button
                        key={color.value}
                        className={`color-option ${customColor === color.value ? 'selected' : ''}`}
                        style={{ background: color.value }}
                        onClick={() => setCustomColor(color.value)}
                        title={t(`bot.colors.${color.key}`)}
                      >
                        {customColor === color.value && 'v'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Style */}
                <div className="setting-group">
                  <label className="setting-label">{t('bot.style')}</label>
                  <div className="style-list">
                    {STYLE_OPTIONS.map((style) => (
                      <button
                        key={style.id}
                        className={`style-option ${customStyle === style.id ? 'selected' : ''}`}
                        onClick={() => handleStyleChange(style.id)}
                      >
                        <span className="style-name">{t(`bot.styles.${style.key}`)}</span>
                        <span className="style-desc">{t(`bot.styleDescs.${style.key}`)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Greeting */}
                <div className="setting-group">
                  <label className="setting-label">{t('bot.greeting')}</label>
                  <textarea
                    className="setting-textarea"
                    value={customGreeting}
                    onChange={(e) => setCustomGreeting(e.target.value)}
                    placeholder={t('bot.greetingPlaceholder')}
                    rows={2}
                    maxLength={100}
                  />
                </div>

                {/* Preview */}
                <div className="preview-section">
                  <label className="setting-label">{t('bot.preview')}</label>
                  <div className="preview-bubble">
                    <div className="preview-avatar">
                      <AvatarDisplay avatar={customAvatar} size="lg" color={customColor} />
                    </div>
                    <div className="preview-content">
                      <div className="preview-header">
                        <span className="preview-name">{customName || t('bot.noName')}</span>
                        <span className="preview-style" style={{ color: customColor }}>
                          {t(`bot.styles.${customStyle}`)}
                        </span>
                      </div>
                      <div className="preview-message" style={{ borderColor: `${customColor}30` }}>
                        {customGreeting || t('bot.greetingPlaceholder')}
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
                  {t('common.save')}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
