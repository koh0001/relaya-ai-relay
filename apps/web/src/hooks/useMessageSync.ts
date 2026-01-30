import { useState, useEffect, useCallback, useRef } from 'react'
import type { ChatMessage, ChatSession } from '@relaya/shared'
import { relayApi } from '../api'
import { useAuth } from './useAuth'

interface UseMessageSyncOptions {
  botId: string
  style?: string
  customName?: string
  selectedAgentId?: string | null
}

const POLL_INTERVAL = 2000 // Poll every 2 seconds for running jobs

export function useMessageSync({ botId, style, customName, selectedAgentId }: UseMessageSyncOptions) {
  const { token } = useAuth()
  const [session, setSession] = useState<ChatSession | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Initialize or load session (단일 세션 - botId와 무관하게 첫 번째 세션 사용)
  useEffect(() => {
    if (!token) return

    const init = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const sessions = await relayApi.getSessions(token)
        // 사용자의 첫 번째 세션 사용 (봇 변경과 무관하게 대화 유지)
        const existing = sessions[0]

        if (existing) {
          setSession(existing)
          const msgs = await relayApi.getMessages(token, existing.id)
          setMessages(msgs)
        } else {
          const newSession = await relayApi.createSession(token, botId)
          setSession(newSession)
          setMessages([])
        }
      } catch (err) {
        console.error('Failed to init session:', err)
        setError(err instanceof Error ? err.message : 'Failed to initialize session')
      } finally {
        setIsLoading(false)
      }
    }

    init()
  }, [token]) // botId 제거 - 봇 변경해도 세션 유지

  const addMessage = useCallback(async (message: Omit<ChatMessage, 'id' | 'sessionId' | 'userId'>) => {
    if (!session || !token) return null

    const fullMessage: ChatMessage = {
      ...message,
      id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      sessionId: session.id,
      userId: session.userId,
    }

    // Optimistic update
    setMessages(prev => [...prev, fullMessage])

    // Sync to server
    try {
      const response = await relayApi.syncMessages(token, session.id, [fullMessage])
      setMessages(response.messages)
      return fullMessage
    } catch (err) {
      console.error('Failed to sync:', err)
      setError(err instanceof Error ? err.message : 'Failed to sync message')
      // Keep the optimistic update on failure
      return fullMessage
    }
  }, [session, token])

  const updateMessage = useCallback((id: string, updates: Partial<ChatMessage>) => {
    setMessages(prev => prev.map(m =>
      m.id === id ? { ...m, ...updates } : m
    ))
  }, [])

  const syncToServer = useCallback(async () => {
    if (!session || !token || messages.length === 0) return

    try {
      const response = await relayApi.syncMessages(token, session.id, messages)
      setMessages(response.messages)
    } catch (err) {
      console.error('Failed to sync to server:', err)
      setError(err instanceof Error ? err.message : 'Failed to sync to server')
    }
  }, [session, token, messages])

  // Send message and get AI response
  const sendMessage = useCallback(async (content: string) => {
    if (!session || !token) return null

    // 1. 사용자 메시지를 먼저 표시 (optimistic update)
    const userMessage: ChatMessage = {
      id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      sessionId: session.id,
      userId: session.userId,
      content,
      sender: 'user',
      timestamp: new Date().toISOString(),
    }
    setMessages(prev => [...prev, userMessage])

    // 2. 봇 응답 대기 (typing indicator가 이미 표시됨)
    try {
      const response = await relayApi.sendChat(token, session.id, content, botId, style, customName, selectedAgentId)
      // 서버에서 받은 메시지로 교체 (사용자 메시지 ID가 다를 수 있음)
      setMessages(prev => {
        // 임시 사용자 메시지 제거하고 서버 응답으로 교체
        const withoutTemp = prev.filter(m => m.id !== userMessage.id)
        return [...withoutTemp, response.userMessage, response.botMessage]
      })
      return response.botMessage
    } catch (err) {
      console.error('Failed to send message:', err)
      setError(err instanceof Error ? err.message : 'Failed to send message')
      // 에러 시 사용자 메시지는 유지
      return null
    }
  }, [session, token, botId, style, customName, selectedAgentId])

  // 새 대화 시작 (세션 초기화)
  const clearSession = useCallback(async () => {
    if (!token) return

    setIsLoading(true)
    try {
      // 새 세션 생성
      const newSession = await relayApi.createSession(token, botId)
      setSession(newSession)
      setMessages([])
    } catch (err) {
      console.error('Failed to create new session:', err)
      setError(err instanceof Error ? err.message : 'Failed to clear session')
    } finally {
      setIsLoading(false)
    }
  }, [token, botId])

  // Poll for updates when there are running jobs
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    const hasRunningJob = messages.some(m => m.status === 'running')

    if (hasRunningJob && session && token) {
      // Start polling
      if (!pollingRef.current) {
        pollingRef.current = setInterval(async () => {
          try {
            const updatedMessages = await relayApi.getMessages(token, session.id)
            // Only update if there are changes
            const stillRunning = updatedMessages.some(m => m.status === 'running')
            setMessages(updatedMessages)

            // Stop polling if no more running jobs
            if (!stillRunning && pollingRef.current) {
              clearInterval(pollingRef.current)
              pollingRef.current = null
            }
          } catch (err) {
            console.error('Failed to poll messages:', err)
          }
        }, POLL_INTERVAL)
      }
    } else {
      // Stop polling
      if (pollingRef.current) {
        clearInterval(pollingRef.current)
        pollingRef.current = null
      }
    }

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current)
        pollingRef.current = null
      }
    }
  }, [messages, session, token])

  return {
    messages,
    addMessage,
    updateMessage,
    syncToServer,
    sendMessage,
    clearSession,
    isLoading,
    error,
    session
  }
}
