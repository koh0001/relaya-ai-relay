import { createContext, useContext, useState, ReactNode } from 'react'

export interface BotPersonality {
  id: string
  name: string
  avatar: string
  color: string
  greeting: string
  style: 'cute' | 'formal' | 'friendly' | 'tsundere' | 'butler'
}

const DEFAULT_PERSONALITIES: BotPersonality[] = [
  {
    id: 'mochi',
    name: '모치',
    avatar: '🐱',
    color: '#ff8a80',
    greeting: '안녕~ 오늘도 뭐든 도와줄게! 뭘 해볼까? ✨',
    style: 'cute'
  },
  {
    id: 'luna',
    name: '루나',
    avatar: '🌙',
    color: '#b39ddb',
    greeting: '어서오세요~ 루나가 도와드릴게요! 💫',
    style: 'friendly'
  },
  {
    id: 'mint',
    name: '민트',
    avatar: '🍃',
    color: '#80cbc4',
    greeting: '뭐...뭐야, 또 왔어? 어쩔 수 없지, 도와줄게... 흥!',
    style: 'tsundere'
  },
  {
    id: 'alfred',
    name: '알프레드',
    avatar: '🎩',
    color: '#90a4ae',
    greeting: '안녕하십니까, 주인님. 무엇을 도와드릴까요?',
    style: 'butler'
  },
  {
    id: 'sunny',
    name: '써니',
    avatar: '🌻',
    color: '#ffb74d',
    greeting: '하이하이~! 오늘 뭐 재밌는 거 해볼까? 🎉',
    style: 'cute'
  }
]

interface BotContextType {
  bot: BotPersonality
  setBot: (bot: BotPersonality) => void
  availableBots: BotPersonality[]
  customBot: BotPersonality | null
  setCustomBot: (bot: BotPersonality | null) => void
}

const BotContext = createContext<BotContextType | null>(null)

export function BotProvider({ children }: { children: ReactNode }) {
  const [bot, setBot] = useState<BotPersonality>(DEFAULT_PERSONALITIES[0])
  const [customBot, setCustomBot] = useState<BotPersonality | null>(null)

  return (
    <BotContext.Provider value={{
      bot: customBot || bot,
      setBot,
      availableBots: DEFAULT_PERSONALITIES,
      customBot,
      setCustomBot
    }}>
      {children}
    </BotContext.Provider>
  )
}

export function useBot() {
  const context = useContext(BotContext)
  if (!context) {
    throw new Error('useBot must be used within BotProvider')
  }
  return context
}

// 말투 변환 함수
export function transformMessage(message: string, style: BotPersonality['style']): string {
  switch (style) {
    case 'cute':
      return message
        .replace(/\./g, '~')
        .replace(/!/g, '! ✨')
        .replace(/\?/g, '? 🤔')
        + ' 💕'
    case 'tsundere':
      return '흥... ' + message.replace(/!/g, '...!') + ' 별거 아니야!'
    case 'butler':
      return message.replace(/\./g, '옵니다.').replace(/요/g, '옵니다') + ' 주인님.'
    case 'friendly':
      return message + ' 😊'
    default:
      return message
  }
}
