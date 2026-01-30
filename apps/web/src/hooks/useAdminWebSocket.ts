import { useEffect, useRef, useState, useCallback } from 'react'
import { getApiBaseUrl } from '../api'

export interface AgentEvent {
  type: 'agent_event'
  eventType: 'agent:connected' | 'agent:disconnected' | 'agent:status_changed'
  agentId: string
  status: 'online' | 'offline' | 'busy'
  timestamp: string
}

interface UseAdminWebSocketOptions {
  enabled?: boolean
  onAgentEvent?: (event: AgentEvent) => void
}

export function useAdminWebSocket({ enabled = true, onAgentEvent }: UseAdminWebSocketOptions = {}) {
  const [isConnected, setIsConnected] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<number | null>(null)

  const connect = useCallback(() => {
    const token = localStorage.getItem('auth_token')
    if (!token || !enabled) return

    // Get WebSocket URL from API base URL
    const apiBase = getApiBaseUrl()
    const wsBase = apiBase.replace(/^http/, 'ws')
    const wsUrl = `${wsBase}/ws/admin?token=${encodeURIComponent(token)}`

    try {
      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setIsConnected(true)
        console.log('[AdminWS] Connected')
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)

          if (data.type === 'agent_event' && onAgentEvent) {
            onAgentEvent(data as AgentEvent)
          }
        } catch (err) {
          console.error('[AdminWS] Failed to parse message:', err)
        }
      }

      ws.onclose = () => {
        setIsConnected(false)
        console.log('[AdminWS] Disconnected')

        // Attempt to reconnect after 3 seconds
        if (enabled) {
          reconnectTimeoutRef.current = window.setTimeout(() => {
            connect()
          }, 3000)
        }
      }

      ws.onerror = (err) => {
        console.error('[AdminWS] Error:', err)
      }
    } catch (err) {
      console.error('[AdminWS] Failed to connect:', err)
    }
  }, [enabled, onAgentEvent])

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = null
    }

    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
  }, [])

  useEffect(() => {
    if (enabled) {
      connect()
    }

    return () => {
      disconnect()
    }
  }, [enabled, connect, disconnect])

  return { isConnected }
}
