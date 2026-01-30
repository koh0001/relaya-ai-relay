import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import type { Avatar } from '@relaya/shared'

export interface BotPersonality {
  id: string
  name: string
  avatar: Avatar
  color: string
  greeting: string
  style: 'cute' | 'formal' | 'friendly' | 'tsundere' | 'butler'
}

const DEFAULT_PERSONALITIES: BotPersonality[] = [
  {
    id: 'mochi',
    name: '모치',
    avatar: { type: 'emoji', value: '🐱' },
    color: '#ff8a80',
    greeting: '안녕~ 오늘도 뭐든 도와줄게! 뭘 해볼까? ✨',
    style: 'cute'
  },
  {
    id: 'luna',
    name: '루나',
    avatar: { type: 'emoji', value: '🌙' },
    color: '#b39ddb',
    greeting: '어서오세요~ 루나가 도와드릴게요! 💫',
    style: 'friendly'
  },
  {
    id: 'mint',
    name: '민트',
    avatar: { type: 'emoji', value: '🍃' },
    color: '#80cbc4',
    greeting: '뭐...뭐야, 또 왔어? 어쩔 수 없지, 도와줄게... 흥!',
    style: 'tsundere'
  },
  {
    id: 'alfred',
    name: '알프레드',
    avatar: { type: 'emoji', value: '🎩' },
    color: '#90a4ae',
    greeting: '안녕하십니까, 주인님. 무엇을 도와드릴까요?',
    style: 'butler'
  },
  {
    id: 'sunny',
    name: '써니',
    avatar: { type: 'emoji', value: '🌻' },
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

const STORAGE_KEY = 'relaya:custom-bot'
const SELECTED_BOT_KEY = 'relaya:selected-bot-id'

export function BotProvider({ children }: { children: ReactNode }) {
  const [selectedBotId, setSelectedBotId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(SELECTED_BOT_KEY) || DEFAULT_PERSONALITIES[0].id
    }
    return DEFAULT_PERSONALITIES[0].id
  })
  const [customBot, setCustomBot] = useState<BotPersonality | null>(null)

  // Get the current bot based on selectedBotId or customBot
  const bot = customBot || DEFAULT_PERSONALITIES.find(b => b.id === selectedBotId) || DEFAULT_PERSONALITIES[0]

  // Wrapper to update selectedBotId and persist
  const setBot = (newBot: BotPersonality) => {
    setSelectedBotId(newBot.id)
    localStorage.setItem(SELECTED_BOT_KEY, newBot.id)
  }

  // Load customBot from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        setCustomBot(JSON.parse(saved))
      } catch {
        // Invalid JSON, ignore
      }
    }
  }, [])

  // Save to localStorage when customBot changes
  useEffect(() => {
    if (customBot) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customBot))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  }, [customBot])

  return (
    <BotContext.Provider value={{
      bot,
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
