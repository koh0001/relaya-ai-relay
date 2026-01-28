import type { Avatar } from '@relaya/shared'
import { normalizeAvatar } from '@relaya/shared'
import './AvatarDisplay.css'

interface AvatarDisplayProps {
  avatar: string | Avatar
  size?: 'sm' | 'md' | 'lg'
  color?: string
  className?: string
}

const SIZE_MAP = { sm: 36, md: 40, lg: 44 }
const FONT_MAP = { sm: 18, md: 20, lg: 24 }

export function AvatarDisplay({ avatar, size = 'md', color, className = '' }: AvatarDisplayProps) {
  const normalized = normalizeAvatar(avatar)
  const px = SIZE_MAP[size]
  const font = FONT_MAP[size]

  const style = {
    width: px,
    height: px,
    background: color ? `${color}20` : undefined,
  }

  if (normalized.type === 'emoji') {
    return (
      <div className={`avatar-display ${className}`} style={style}>
        <span style={{ fontSize: font }}>{normalized.value}</span>
      </div>
    )
  }

  // URL or File (both are image URLs)
  return (
    <div className={`avatar-display ${className}`} style={style}>
      <img
        src={normalized.value}
        alt="Bot avatar"
        onError={(e) => {
          // Fallback to default emoji on error
          e.currentTarget.style.display = 'none'
          e.currentTarget.parentElement!.innerHTML = '<span style="font-size: 20px">🤖</span>'
        }}
      />
    </div>
  )
}
