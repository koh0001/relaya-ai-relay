import { useMemo, useState } from 'react'
import { useBot } from '../context/BotContext'
import { AvatarDisplay } from './AvatarDisplay'
import { ChoiceButtons } from './ChoiceButtons'
import { MessageDetailModal } from './MessageDetailModal'
import './MessageBubble.css'

interface Choice {
  label: string
  command: string
}

interface Message {
  id: string
  content: string
  sender: 'user' | 'bot'
  timestamp: Date
  status?: 'pending' | 'running' | 'success' | 'error'
  jobId?: string
  choices?: Choice[]
}

interface MessageBubbleProps {
  message: Message
  showAvatar?: boolean
  isLast?: boolean
  showChoices?: boolean
  onChoiceSelect?: (command: string) => void
  choicesDisabled?: boolean
}

const MAX_PREVIEW_CHARS = 200
const MAX_PREVIEW_LINES = 4

export function MessageBubble({
  message,
  showAvatar,
  showChoices = false,
  onChoiceSelect,
  choicesDisabled = false
}: MessageBubbleProps) {
  const { bot } = useBot()
  const isBot = message.sender === 'bot'
  const [showModal, setShowModal] = useState(false)

  // Agent job = has job status (running, success, error)
  const isAgentJob = isBot && (message.status === 'running' || message.status === 'success' || message.status === 'error')

  // Command result = has choices (slash command response)
  const isCommandResult = isBot && !isAgentJob && message.choices && message.choices.length > 0

  // Collapsible block = agent job OR command result
  const isCollapsibleBlock = isAgentJob || isCommandResult

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  // Get preview content for collapsible blocks
  const displayContent = useMemo(() => {
    // Collapsible blocks show truncated preview
    if (isCollapsibleBlock) {
      const lines = message.content.split('\n')
      let truncated = lines.slice(0, MAX_PREVIEW_LINES).join('\n')
      if (truncated.length > MAX_PREVIEW_CHARS) {
        truncated = truncated.slice(0, MAX_PREVIEW_CHARS)
      }
      return truncated
    }
    // Regular messages show full content
    return message.content
  }, [message.content, isCollapsibleBlock])

  return (
    <>
      <div
        className={`message-row ${isBot ? 'bot' : 'user'} animate-in`}
        role="article"
        aria-label={`${isBot ? bot.name : 'You'}, ${formatTime(message.timestamp)}`}
      >
        {isBot && showAvatar && (
          <div className="message-avatar">
            <AvatarDisplay avatar={bot.avatar} size="sm" color={bot.color} />
          </div>
        )}

        <div className="message-content">
          {isBot && <span className="message-name">{bot.name}</span>}

          <div
            className={`message-bubble ${isBot ? 'bot-bubble' : 'user-bubble'} ${isCollapsibleBlock ? 'agent-response-block' : ''} ${isCommandResult ? 'command-result' : ''}`}
            style={isBot ? { borderColor: `${bot.color}30` } : undefined}
          >
            {isAgentJob && (
              <div className={`agent-response-header ${message.status}`}>
                <span className="agent-response-label">
                  {message.status === 'running' && '⚡ 작업 진행중'}
                  {message.status === 'success' && '✅ 작업 완료'}
                  {message.status === 'error' && '❌ 작업 실패'}
                </span>
              </div>
            )}

            {isCommandResult && (
              <div className="agent-response-header command">
                <span className="agent-response-label">📋 명령 결과</span>
              </div>
            )}

            <p className="message-text">{displayContent}</p>

            {isCollapsibleBlock && (
              <div className="agent-response-footer">
                <span className="truncated-indicator">내용이 더 있습니다...</span>
                <button
                  className="detail-btn"
                  onClick={() => setShowModal(true)}
                >
                  자세히 보기
                </button>
              </div>
            )}

            {message.status === 'pending' && (
              <div className="message-status pending">
                ⏳ 대기중...
              </div>
            )}

            {isBot && showChoices && message.choices && message.choices.length > 0 && onChoiceSelect && (
              <ChoiceButtons
                choices={message.choices}
                onSelect={onChoiceSelect}
                disabled={choicesDisabled}
              />
            )}
          </div>

          <span className="message-time">{formatTime(message.timestamp)}</span>
        </div>
      </div>

      <MessageDetailModal
        content={message.content}
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={isAgentJob ? (message.status === 'running' ? '진행중인 작업' : '에이전트 작업 결과') : isCommandResult ? '명령 실행 결과' : isBot ? `${bot.name}의 응답` : '내 메시지'}
      />
    </>
  )
}
