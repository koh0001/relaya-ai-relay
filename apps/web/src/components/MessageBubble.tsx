import { useBot } from '../context/BotContext'
import { AvatarDisplay } from './AvatarDisplay'
import { ChoiceButtons } from './ChoiceButtons'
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

export function MessageBubble({
  message,
  showAvatar,
  showChoices = false,
  onChoiceSelect,
  choicesDisabled = false
}: MessageBubbleProps) {
  const { bot } = useBot()
  const isBot = message.sender === 'bot'

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  return (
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
          className={`message-bubble ${isBot ? 'bot-bubble' : 'user-bubble'}`}
          style={isBot ? { borderColor: `${bot.color}30` } : undefined}
        >
          <p className="message-text">{message.content}</p>

          {message.status && message.status !== 'success' && (
            <div className={`message-status ${message.status}`}>
              {message.status === 'pending' && '⏳ 대기중...'}
              {message.status === 'running' && '⚡ 실행중...'}
              {message.status === 'error' && '❌ 오류 발생'}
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
  )
}
