import { useState, useRef, useEffect } from 'react'
import { useBot, transformMessage } from '../context/BotContext'
import { ChatHeader } from '../components/ChatHeader'
import { MessageBubble } from '../components/MessageBubble'
import { ChatInput } from '../components/ChatInput'
import { TypingIndicator } from '../components/TypingIndicator'
import './ChatScreen.css'

interface Message {
  id: string
  content: string
  sender: 'user' | 'bot'
  timestamp: Date
  status?: 'pending' | 'running' | 'success' | 'error'
}

interface ChatScreenProps {
  onOpenSettings: () => void
}

export function ChatScreen({ onOpenSettings }: ChatScreenProps) {
  const { bot } = useBot()
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      content: bot.greeting,
      sender: 'bot',
      timestamp: new Date()
    }
  ])
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isTyping])

  // 봇이 바뀌면 인사말 변경
  useEffect(() => {
    setMessages([{
      id: '1',
      content: bot.greeting,
      sender: 'bot',
      timestamp: new Date()
    }])
  }, [bot.id])

  const handleSend = async (content: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      content,
      sender: 'user',
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setIsTyping(true)

    // 가상의 응답 시뮬레이션
    setTimeout(() => {
      const responses = [
        '알겠어! 지금 바로 해볼게~',
        '음... 한번 확인해볼게!',
        '오 좋은 생각이야! 해볼까?',
        '잠깐만 기다려~ 금방 할게!',
      ]
      const randomResponse = responses[Math.floor(Math.random() * responses.length)]

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: transformMessage(randomResponse, bot.style),
        sender: 'bot',
        timestamp: new Date(),
        status: 'success'
      }

      setIsTyping(false)
      setMessages(prev => [...prev, botMessage])
    }, 1500)
  }

  return (
    <div className="chat-screen">
      <ChatHeader onOpenSettings={onOpenSettings} />

      <div className="chat-messages">
        <div className="messages-container">
          {messages.map((message, index) => (
            <MessageBubble
              key={message.id}
              message={message}
              showAvatar={message.sender === 'bot'}
              isLast={index === messages.length - 1}
            />
          ))}

          {isTyping && <TypingIndicator />}

          <div ref={messagesEndRef} />
        </div>
      </div>

      <ChatInput onSend={handleSend} disabled={isTyping} />
    </div>
  )
}
