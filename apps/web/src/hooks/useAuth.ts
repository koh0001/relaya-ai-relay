import { useState, useEffect, useCallback } from 'react'

const TOKEN_KEY = 'relaya:user-token'

export interface AuthPayload {
  userId: string
  nickname: string
  role: 'user' | 'admin' | 'master'
  createdAt: string
}

// Browser-compatible token decoding with validation
function decodeToken(token: string): AuthPayload | null {
  try {
    // Basic token format validation
    if (!token || typeof token !== 'string' || token.length < 10) {
      return null
    }

    const decoded = JSON.parse(atob(token))

    // Validate required fields exist and have correct types
    if (
      typeof decoded.userId !== 'string' ||
      !decoded.userId
    ) {
      return null
    }

    return {
      userId: decoded.userId,
      nickname: typeof decoded.nickname === 'string' ? decoded.nickname : 'Anonymous',
      role: ['user', 'admin', 'master'].includes(decoded.role) ? decoded.role : 'user',
      createdAt: typeof decoded.createdAt === 'string' ? decoded.createdAt : new Date().toISOString(),
    }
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
