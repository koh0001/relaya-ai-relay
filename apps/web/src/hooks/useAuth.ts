import { useState, useEffect, useCallback } from 'react'

const TOKEN_KEY = 'relaya:user-token'

export interface AuthPayload {
  userId: string
  nickname: string
  role: 'user' | 'admin' | 'master'
  createdAt: string
}

// Browser-compatible token decoding
function decodeToken(token: string): AuthPayload | null {
  try {
    const decoded = JSON.parse(atob(token))
    // Support both old and new token formats
    if (decoded.userId) {
      return {
        userId: decoded.userId,
        nickname: decoded.nickname || 'Anonymous',
        role: decoded.role || 'user',
        createdAt: decoded.createdAt || new Date().toISOString(),
      }
    }
    return null
  } catch {
    return null
  }
}

export function useAuth() {
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem(TOKEN_KEY)
    if (stored) {
      setToken(stored)
    }
    setIsLoading(false)
  }, [])

  const payload = token ? decodeToken(token) : null

  const login = useCallback((newToken: string) => {
    localStorage.setItem(TOKEN_KEY, newToken)
    setToken(newToken)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
  }, [])

  const isAuthenticated = !!payload
  const isAdmin = payload?.role === 'admin' || payload?.role === 'master'
  const isMaster = payload?.role === 'master'

  return {
    token,
    userId: payload?.userId ?? null,
    nickname: payload?.nickname ?? null,
    role: payload?.role ?? null,
    isAuthenticated,
    isAdmin,
    isMaster,
    isLoading,
    login,
    logout,
  }
}
