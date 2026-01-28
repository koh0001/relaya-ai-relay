import { useBot } from '../context/BotContext'
import { AvatarDisplay } from './AvatarDisplay'
import './TypingIndicator.css'

export function TypingIndicator() {
  const { bot } = useBot()

  return (
    <div className="typing-row animate-in">
      <div className="typing-avatar">
        <AvatarDisplay avatar={bot.avatar} size="sm" color={bot.color} />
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
