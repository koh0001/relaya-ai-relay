import { useBot } from '../context/BotContext'
import { AvatarDisplay } from './AvatarDisplay'
import './MessageBubble.css'

interface Message {
  id: string
  content: string
  sender: 'user' | 'bot'
  timestamp: Date
  status?: 'pending' | 'running' | 'success' | 'error'
}

interface MessageBubbleProps {
  message: Message
  showAvatar?: boolean
  isLast?: boolean
}

export function MessageBubble({ message, showAvatar }: MessageBubbleProps) {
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
    <div className={`message-row ${isBot ? 'bot' : 'user'} animate-in`}>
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
        </div>

        <span className="message-time">{formatTime(message.timestamp)}</span>
      </div>
    </div>
  )
}
