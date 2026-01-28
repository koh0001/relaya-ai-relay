import { useState, useEffect, useCallback } from 'react'
import type { ChatMessage, ChatSession } from '@relaya/shared'
import { relayApi } from '../api'
import { useAuth } from './useAuth'

export function useMessageSync(botId: string) {
  const { token } = useAuth()
  const [session, setSession] = useState<ChatSession | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Initialize or load session
  useEffect(() => {
    if (!token) return

    const init = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const sessions = await relayApi.getSessions(token)
        const existing = sessions.find(s => s.botId === botId)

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
  }, [token, botId])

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
    }
  }, [session, token, messages])

  return {
    messages,
    addMessage,
    updateMessage,
    syncToServer,
    isLoading,
    error,
    session
  }
}
