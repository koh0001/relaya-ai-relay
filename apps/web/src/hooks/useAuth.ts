import { useState, useEffect } from 'react'

const TOKEN_KEY = 'relaya:user-token'

// Browser-compatible token generation
function generateUserToken(): string {
  const userId = crypto.randomUUID()
  const payload = JSON.stringify({ userId, createdAt: new Date().toISOString() })
  return btoa(payload)
}

// Browser-compatible token decoding
function decodeUserToken(token: string): string | null {
  try {
    const decoded = JSON.parse(atob(token))
    return decoded.userId ?? null
  } catch {
    return null
  }
}

export function useAuth() {
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    let stored = localStorage.getItem(TOKEN_KEY)
    if (!stored) {
      stored = generateUserToken()
      localStorage.setItem(TOKEN_KEY, stored)
    }
    setToken(stored)
  }, [])

  const userId = token ? decodeUserToken(token) : null

  return { token, userId }
}
