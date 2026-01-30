import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useBot, transformMessage } from '../context/BotContext'
import { ChatHeader } from '../components/ChatHeader'
import { MessageBubble } from '../components/MessageBubble'
import { ChatInput } from '../components/ChatInput'
import { TypingIndicator } from '../components/TypingIndicator'
import { relayApi, type Agent, type UserAgent } from '../api'
import { useMessageSync } from '../hooks/useMessageSync'
import { useAuth } from '../hooks/useAuth'
import './ChatScreen.css'

const SELECTED_AGENT_KEY = 'relaya:selectedAgentId'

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
  const { t } = useTranslation()
  const { bot } = useBot()
  const { token } = useAuth()

  // Agent selection state (must be before useMessageSync)
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(SELECTED_AGENT_KEY)
    }
    return null
  })

  const {
    messages: syncedMessages,
    addMessage: addSyncedMessage,
    updateMessage: updateSyncedMessage,
    sendMessage: sendChatMessage,
    clearSession,
    isLoading: isSyncLoading,
    session
  } = useMessageSync({
    botId: bot.id,
    style: bot.style,
    customName: bot.id === 'custom' ? bot.name : undefined,
    selectedAgentId
  })

  // Convert ChatMessage (timestamp as string) to local Message (timestamp as Date) for display
  const messages: Message[] = useMemo(() =>
    syncedMessages.map(m => ({
      ...m,
      timestamp: new Date(m.timestamp),
      choices: m.choices
    })),
    [syncedMessages]
  )

  const [isTyping, setIsTyping] = useState(false)
  const [agents, setAgents] = useState<Agent[]>([])
  const [userAgents, setUserAgents] = useState<UserAgent[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [aiEnabled, setAiEnabled] = useState(false)
  const [greetingSent, setGreetingSent] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // 에이전트 선택 핸들러 (localStorage 저장)
  const handleAgentSelect = useCallback((agentId: string | null) => {
    setSelectedAgentId(agentId)
    if (agentId) {
      localStorage.setItem(SELECTED_AGENT_KEY, agentId)
    } else {
      localStorage.removeItem(SELECTED_AGENT_KEY)
    }
  }, [])

  // New chat handler
  const handleNewChat = useCallback(async () => {
    if (confirm(t('chat.newChatConfirm'))) {
      await clearSession()
      setGreetingSent(false)
    }
  }, [clearSession, t])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isTyping])

  // Check relay connection, agents, and AI status
  useEffect(() => {
    const checkConnection = async () => {
      try {
        await relayApi.health()
        const onlineAgents = await relayApi.getAgents()
        setAgents(onlineAgents)
        setIsConnected(true)

        // Check AI status if token is available
        if (token) {
          try {
            const status = await relayApi.getAIStatus(token)
            setAiEnabled(status.aiEnabled)
          } catch {
            setAiEnabled(false)
          }
        }
      } catch {
        setIsConnected(false)
        setAgents([])
        setAiEnabled(false)
      }
    }

    checkConnection()
    const interval = setInterval(checkConnection, 30000) // 30초마다 체크
    return () => clearInterval(interval)
  }, [token])

  // Fetch user's team agents
  useEffect(() => {
    if (!token) {
      setUserAgents([])
      return
    }

    const fetchUserAgents = async () => {
      try {
        const agents = await relayApi.getUserAgents(token)
        setUserAgents(agents)
      } catch (err) {
        console.error('Failed to fetch user agents:', err)
        setUserAgents([])
      }
    }

    fetchUserAgents()
    const interval = setInterval(fetchUserAgents, 30000) // 30초마다 갱신
    return () => clearInterval(interval)
  }, [token])

  // Add greeting message when session is created and has no messages
  useEffect(() => {
    if (!isSyncLoading && syncedMessages.length === 0 && !greetingSent) {
      setGreetingSent(true)
      addSyncedMessage({
        content: bot.greeting,
        sender: 'bot',
        timestamp: new Date().toISOString()
      })
    }
  }, [isSyncLoading, syncedMessages.length, greetingSent, bot.greeting, addSyncedMessage])

  // Reset greeting sent flag when bot changes
  useEffect(() => {
    setGreetingSent(false)
  }, [bot.id])

  const addBotMessage = async (content: string, status?: Message['status'], jobId?: string) => {
    const result = await addSyncedMessage({
      content: transformMessage(content, bot.style),
      sender: 'bot',
      timestamp: new Date().toISOString(),
      status,
      jobId
    })
    return result?.id || ''
  }

  const updateMessage = (id: string, updates: Partial<Message>) => {
    // Convert timestamp to ISO string if it's a Date
    const syncUpdates: Record<string, unknown> = { ...updates }
    if (updates.timestamp instanceof Date) {
      syncUpdates.timestamp = updates.timestamp.toISOString()
    }
    updateSyncedMessage(id, syncUpdates)
  }

  // Handle choice button selection
  const handleChoiceSelect = useCallback(async (command: string) => {
    if (!token || !session || isTyping) return

    setIsTyping(true)

    try {
      const response = await relayApi.sendCommand(token, session.id, command, bot.id)
      // The response contains both userMessage and botMessage (same format as sendChat)
      // We need to add them to the synced messages
      const userMsg = {
        ...response.userMessage,
        timestamp: response.userMessage.timestamp
      }
      const botMsg = {
        ...response.botMessage,
        timestamp: response.botMessage.timestamp,
        choices: response.botMessage.choices
      }

      // Add both messages to sync
      await addSyncedMessage({
        content: userMsg.content,
        sender: 'user',
        timestamp: userMsg.timestamp
      })
      await addSyncedMessage({
        content: botMsg.content,
        sender: 'bot',
        timestamp: botMsg.timestamp,
        choices: botMsg.choices
      })
    } catch (err) {
      console.error('Command error:', err)
      await addBotMessage(t('errors.commandExecution'), 'error')
    } finally {
      setIsTyping(false)
    }
  }, [token, session, bot.id, isTyping, addSyncedMessage, addBotMessage])

  const handleSend = async (content: string) => {
    console.log('[Chat] handleSend:', { content, isConnected, hasSession: !!session, hasToken: !!token })
    setIsTyping(true)

    // Check connection
    if (!isConnected) {
      console.log('[Chat] Not connected, showing offline error')
      await addSyncedMessage({
        content,
        sender: 'user',
        timestamp: new Date().toISOString()
      })
      setIsTyping(false)
      await addBotMessage(t('errors.serverConnect'), 'error')
      return
    }

    // Check session validity
    if (!session) {
      console.log('[Chat] No session available')
      await addSyncedMessage({
        content,
        sender: 'user',
        timestamp: new Date().toISOString()
      })
      setIsTyping(false)
      await addBotMessage(t('chat.sessionLoading'), 'error')
      return
    }

    // Parse command
    const command = parseCommand(content)
    console.log('[Chat] Parsed command:', command)

    if (!command) {
      // No command found - use Claude AI for conversational response
      console.log('[Chat] No command, using AI response')
      try {
        const response = await sendChatMessage(content)
        console.log('[Chat] AI response received:', !!response)
      } catch (err) {
        console.error('[Chat] AI error:', err)
        // Fallback: add user message and error
        await addSyncedMessage({
          content,
          sender: 'user',
          timestamp: new Date().toISOString()
        })
        const errorMessage = err instanceof Error ? err.message : t('errors.unknown')
        await addBotMessage(`${t('errors.responseError')}: ${errorMessage}`, 'error')
      }
      setIsTyping(false)
      return
    }

    // For commands, add user message first
    await addSyncedMessage({
      content,
      sender: 'user',
      timestamp: new Date().toISOString()
    })

    // Refresh agent status before executing command
    let currentAgents: Agent[] = agents
    try {
      currentAgents = await relayApi.getAgents()
      setAgents(currentAgents)
    } catch {
      // Use cached agents if refresh fails
    }

    // Check agents for commands
    if (currentAgents.length === 0) {
      setIsTyping(false)
      await addBotMessage(t('errors.noAgents'), 'error')
      return
    }

    // Execute job - use selected agent or auto-select from user's team agents
    let agent: Agent | undefined
    if (selectedAgentId) {
      // Use specifically selected agent
      agent = currentAgents.find(a => a.agentId === selectedAgentId)
      if (!agent) {
        setIsTyping(false)
        await addBotMessage(t('errors.agentOffline'), 'error')
        return
      }
    } else {
      // Auto-select: prefer online agent from user's team, then any online agent
      const teamAgentIds = new Set(userAgents.map(a => a.agentId))
      agent = currentAgents.find(a => a.status === 'online' && teamAgentIds.has(a.agentId))
        || currentAgents.find(a => a.status === 'online')
        || currentAgents[0]
    }

    try {
      const job = await relayApi.createJob({
        agentId: agent.agentId,
        projectId: 'test-project',
        commandId: command.commandId,
        args: command.args,
      })

      setIsTyping(false)
      const msgId = await addBotMessage(
        `${command.commandId} ${t('status.running')}...`,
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
          content: transformMessage(`${command.commandId} ${t('status.completed')}!`, bot.style),
          status: 'success'
        })
      } else {
        updateMessage(msgId, {
          content: transformMessage(`${command.commandId} ${t('status.failed')}... ${result.error || ''}`, bot.style),
          status: 'error'
        })
      }
    } catch (err) {
      setIsTyping(false)
      await addBotMessage(`${t('status.error')}: ${err instanceof Error ? err.message : t('errors.unknown')}`, 'error')
    }
  }

  return (
    <div className="chat-screen">
      <ChatHeader
        onOpenSettings={onOpenSettings}
        onNewChat={handleNewChat}
        isConnected={isConnected}
        agentCount={agents.length}
        aiEnabled={aiEnabled}
        userAgents={userAgents}
        selectedAgentId={selectedAgentId}
        onAgentSelect={handleAgentSelect}
      />

      <div className="chat-messages">
        <div className="messages-container">
          {isSyncLoading ? (
            <div className="sync-loading" role="status" aria-live="polite" aria-label="Loading messages">
              <TypingIndicator />
              <span className="sync-loading-text">Loading messages...</span>
            </div>
          ) : (
            messages.map((message, index) => {
              // Find the last bot message index to show choices only on it
              const lastBotIndex = messages.reduce((acc, m, i) =>
                m.sender === 'bot' ? i : acc, -1)

              return (
                <MessageBubble
                  key={message.id}
                  message={message}
                  showAvatar={message.sender === 'bot'}
                  isLast={index === messages.length - 1}
                  showChoices={message.sender === 'bot' && index === lastBotIndex}
                  onChoiceSelect={handleChoiceSelect}
                  choicesDisabled={isTyping}
                />
              )
            })
          )}

          {isTyping && <TypingIndicator />}

          <div ref={messagesEndRef} />
        </div>
      </div>

      <ChatInput onSend={handleSend} disabled={isTyping || isSyncLoading} />
    </div>
  )
}
