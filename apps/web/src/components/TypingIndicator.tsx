import { useBot } from '../context/BotContext'
import './TypingIndicator.css'

export function TypingIndicator() {
  const { bot } = useBot()

  return (
    <div className="typing-row animate-in">
      <div
        className="typing-avatar"
        style={{ background: `${bot.color}20` }}
      >
        <span>{bot.avatar}</span>
      </div>

      <div className="typing-bubble">
        <div className="typing-dots">
          <span className="dot"></span>
          <span className="dot"></span>
          <span className="dot"></span>
        </div>
      </div>
    </div>
  )
}
