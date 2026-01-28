import { useState, useRef } from 'react'
import type { Avatar } from '@relaya/shared'
import { AvatarDisplay } from './AvatarDisplay'
import './AvatarUploader.css'

const EMOJI_OPTIONS = ['🐱', '🐰', '🐻', '🦊', '🐼', '🌙', '⭐', '🌸', '🍃', '🌻', '🎀', '💫', '🦋', '🍰', '🧁', '🎩', '👑', '🎭', '🤖', '👻']
const MAX_FILE_SIZE = 500 * 1024 // 500KB

interface AvatarUploaderProps {
  value: Avatar
  onChange: (avatar: Avatar) => void
  color?: string
}

export function AvatarUploader({ value, onChange, color }: AvatarUploaderProps) {
  const [tab, setTab] = useState<'emoji' | 'url' | 'file'>(value.type)
  const [urlInput, setUrlInput] = useState(value.type === 'url' ? value.value : '')
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleEmojiSelect = (emoji: string) => {
    onChange({ type: 'emoji', value: emoji })
    setError(null)
  }

  const handleUrlSubmit = () => {
    try {
      const url = new URL(urlInput)
      // Validate URL points to an image by checking extension
      const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.ico']
      const pathname = url.pathname.toLowerCase()
      const hasImageExtension = imageExtensions.some(ext => pathname.endsWith(ext))

      if (!hasImageExtension) {
        setError('이미지 URL을 입력해주세요 (.png, .jpg, .gif 등)')
        return
      }

      onChange({ type: 'url', value: urlInput })
      setError(null)
    } catch {
      setError('유효한 URL을 입력해주세요')
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > MAX_FILE_SIZE) {
      setError('파일 크기는 500KB 이하여야 합니다')
      return
    }

    if (!file.type.startsWith('image/')) {
      setError('이미지 파일만 업로드 가능합니다')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      onChange({ type: 'file', value: reader.result as string })
      setError(null)
    }
    reader.onerror = () => {
      setError('파일 읽기에 실패했습니다. 다시 시도해주세요.')
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="avatar-uploader">
      <div className="avatar-preview">
        <AvatarDisplay avatar={value} size="lg" color={color} />
      </div>

      <div className="avatar-tabs">
        <button className={tab === 'emoji' ? 'active' : ''} onClick={() => setTab('emoji')}>이모지</button>
        <button className={tab === 'url' ? 'active' : ''} onClick={() => setTab('url')}>URL</button>
        <button className={tab === 'file' ? 'active' : ''} onClick={() => setTab('file')}>업로드</button>
      </div>

      {tab === 'emoji' && (
        <div className="emoji-grid">
          {EMOJI_OPTIONS.map(emoji => (
            <button
              key={emoji}
              className={value.type === 'emoji' && value.value === emoji ? 'selected' : ''}
              onClick={() => handleEmojiSelect(emoji)}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {tab === 'url' && (
        <div className="url-input">
          <input
            type="url"
            placeholder="https://example.com/avatar.png"
            value={urlInput}
            onChange={e => setUrlInput(e.target.value)}
          />
          <button onClick={handleUrlSubmit}>적용</button>
        </div>
      )}

      {tab === 'file' && (
        <div className="file-input">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />
          <button onClick={() => fileInputRef.current?.click()}>
            파일 선택
          </button>
          <p className="hint">PNG, JPG, GIF (최대 500KB)</p>
        </div>
      )}

      {error && <p className="error">{error}</p>}
    </div>
  )
}
