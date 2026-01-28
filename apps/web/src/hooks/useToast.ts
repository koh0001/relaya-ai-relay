import { useState, useCallback } from 'react'
import type { ToastMessage } from '../components/Toast'

export function useToast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const addToast = useCallback((type: ToastMessage['type'], message: string, duration?: number) => {
    // Use crypto API for stronger ID generation when available
    let randomPart: string
    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
      const bytes = new Uint8Array(8)
      window.crypto.getRandomValues(bytes)
      randomPart = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('')
    } else {
      randomPart = Math.random().toString(36).substring(2, 11) + Math.random().toString(36).substring(2, 11)
    }
    const id = `toast-${Date.now()}-${randomPart}`
    setToasts(prev => [...prev, { id, type, message, duration }])
    return id
  }, [])

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const success = useCallback((message: string, duration?: number) =>
    addToast('success', message, duration), [addToast])

  const error = useCallback((message: string, duration?: number) =>
    addToast('error', message, duration), [addToast])

  const info = useCallback((message: string, duration?: number) =>
    addToast('info', message, duration), [addToast])

  const warning = useCallback((message: string, duration?: number) =>
    addToast('warning', message, duration), [addToast])

  return { toasts, addToast, removeToast, success, error, info, warning }
}
