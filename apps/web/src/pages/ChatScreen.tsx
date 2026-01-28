import { useState, useRef, useEffect } from 'react'
import { useBot, transformMessage } from '../context/BotContext'
import { ChatHeader } from '../components/ChatHeader'
import { MessageBubble } from '../components/MessageBubble'
import { ChatInput } from '../components/ChatInput'
import { TypingIndicator } from '../components/TypingIndicator'
import { relayApi, type Agent } from '../api'
import './ChatScreen.css'

interface Message {
  id: string
  content: string
  sender: 'user' | 'bot'
  timestamp: Date
  status?: 'pending' | 'running' | 'success' | 'error'
  jobId?: string
}

interface ChatScreenProps {
  onOpenSettings: () => void
}

// Parse user input to extract command
function parseCommand(input: string): { commandId: string; args: string[] } | null {
  const lower = input.toLowerCase()

  if (lower.includes('빌드') || lower.includes('build')) {
    return { commandId: 'build', args: [] }
  }
  if (lower.includes('테스트') || lower.includes('test')) {
    return { commandId: 'test', args: [] }
  }
  if (lower.includes('린트') || lower.includes('lint')) {
    return { commandId: 'lint', args: [] }
  }

  return null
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
  const [agents, setAgents] = useState<Agent[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isTyping])

  // Check relay connection and agents
  useEffect(() => {
    const checkConnection = async () => {
      try {
        await relayApi.health()
        const onlineAgents = await relayApi.getAgents()
        setAgents(onlineAgents)
        setIsConnected(true)
      } catch {
        setIsConnected(false)
        setAgents([])
      }
    }

    checkConnection()
    const interval = setInterval(checkConnection, 5000)
    return () => clearInterval(interval)
  }, [])

  // 봇이 바뀌면 인사말 변경
  useEffect(() => {
    setMessages([{
      id: '1',
      content: bot.greeting,
      sender: 'bot',
      timestamp: new Date()
    }])
  }, [bot.id])

  const addBotMessage = (content: string, status?: Message['status'], jobId?: string) => {
    const message: Message = {
      id: Date.now().toString(),
      content: transformMessage(content, bot.style),
      sender: 'bot',
      timestamp: new Date(),
      status,
      jobId
    }
    setMessages(prev => [...prev, message])
    return message.id
  }

  const updateMessage = (id: string, updates: Partial<Message>) => {
    setMessages(prev => prev.map(m =>
      m.id === id ? { ...m, ...updates } : m
    ))
  }

  const handleSend = async (content: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      content,
      sender: 'user',
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setIsTyping(true)

    // Check connection
    if (!isConnected) {
      setIsTyping(false)
      addBotMessage('서버에 연결할 수 없어... 나중에 다시 시도해줘!', 'error')
      return
    }

    // Check agents
    if (agents.length === 0) {
      setIsTyping(false)
      addBotMessage('지금 일할 수 있는 에이전트가 없어... Agent를 먼저 실행해줘!', 'error')
      return
    }

    // Parse command
    const command = parseCommand(content)

    if (!command) {
      // No command found - just chat
      setIsTyping(false)
      const responses = [
        '무슨 명령을 실행할까? (빌드, 테스트, 린트)',
        '도움이 필요하면 "빌드", "테스트", "린트" 같은 명령어를 입력해줘!',
        '뭘 해볼까? build, test, lint 중에 골라줘~',
      ]
      addBotMessage(responses[Math.floor(Math.random() * responses.length)])
      return
    }

    // Execute job
    const agent = agents.find(a => a.status === 'online') || agents[0]

    try {
      const job = await relayApi.createJob({
        agentId: agent.agentId,
        projectId: 'test-project',
        commandId: command.commandId,
        args: command.args,
      })

      setIsTyping(false)
      const msgId = addBotMessage(
        `${command.commandId} 실행중...`,
        'running',
        job.id
      )

      // Poll for completion
      const result = await relayApi.waitForJob(job.id, (updatedJob) => {
        if (updatedJob.status === 'running') {
          updateMessage(msgId, { status: 'running' })
        }
      })

      if (result.status === 'succeeded') {
        updateMessage(msgId, {
          content: transformMessage(`${command.commandId} 완료! 성공했어~`, bot.style),
          status: 'success'
        })
      } else {
        updateMessage(msgId, {
          content: transformMessage(`${command.commandId} 실패... ${result.error || ''}`, bot.style),
          status: 'error'
        })
      }
    } catch (err) {
      setIsTyping(false)
      addBotMessage(`에러가 발생했어: ${err instanceof Error ? err.message : '알 수 없는 오류'}`, 'error')
    }
  }

  return (
    <div className="chat-screen">
      <ChatHeader
        onOpenSettings={onOpenSettings}
        isConnected={isConnected}
        agentCount={agents.length}
      />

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
