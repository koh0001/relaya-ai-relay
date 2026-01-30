import { useTranslation } from 'react-i18next'
import { useBot } from '../context/BotContext'
import { AvatarDisplay } from './AvatarDisplay'
import { AgentSelector } from './AgentSelector'
import type { UserAgent } from '../api'
import './ChatHeader.css'

interface ChatHeaderProps {
  onOpenSettings: () => void
  onNewChat?: () => void
  isConnected?: boolean
  agentCount?: number
  aiEnabled?: boolean
  userAgents?: UserAgent[]
  selectedAgentId?: string | null
  onAgentSelect?: (agentId: string | null) => void
}

export function ChatHeader({
  onOpenSettings,
  onNewChat,
  isConnected = false,
  agentCount = 0,
  aiEnabled = false,
  userAgents,
  selectedAgentId,
  onAgentSelect
}: ChatHeaderProps) {
  const { t } = useTranslation()
  const { bot } = useBot()

  const getStatusText = () => {
    if (!isConnected) return t('status.offline')
    if (aiEnabled) return t('chat.aiEnabled')
    if (agentCount === 0) return t('chat.commandMode')
    return `${t('chat.commandMode')} (${agentCount})`
  }

  const getStatusClass = () => {
    if (!isConnected) return 'offline'
    if (aiEnabled) return 'online'
    if (agentCount === 0) return 'warning'
    return 'online'
  }

  return (
    <header className="chat-header">
      <div className="header-bot-info">
        <div className="header-avatar animate-float">
          <AvatarDisplay avatar={bot.avatar} size="md" color={bot.color} />
        </div>
        <div className="header-text">
          <h1 className="header-name">{bot.name}</h1>
          <span className={`header-status ${getStatusClass()}`}>
            <span className="status-dot"></span>
            {getStatusText()}
          </span>
        </div>
      </div>

      <div className="header-actions">
        {userAgents && onAgentSelect && (
          <AgentSelector
            agents={userAgents}
            selectedAgentId={selectedAgentId ?? null}
            onSelect={onAgentSelect}
            disabled={!isConnected}
          />
        )}

        {onNewChat && (
          <button
            className="header-new-chat-btn"
            onClick={onNewChat}
            aria-label={t('chat.newChat')}
            title={t('chat.newChat')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        )}

        <button
          className="header-settings-btn"
          onClick={onOpenSettings}
          aria-label={t('chat.settings')}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>
    </header>
  )
}
