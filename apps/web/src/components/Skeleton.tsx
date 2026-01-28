import './Skeleton.css'

interface SkeletonProps {
  width?: string | number
  height?: string | number
  variant?: 'text' | 'circular' | 'rectangular' | 'card'
  count?: number
}

export function Skeleton({ width, height, variant = 'text', count = 1 }: SkeletonProps) {
  const items = Array.from({ length: count }, (_, i) => i)

  const getStyle = () => {
    const style: React.CSSProperties = {}
    if (width) style.width = typeof width === 'number' ? `${width}px` : width
    if (height) style.height = typeof height === 'number' ? `${height}px` : height
    if (!width && variant === 'text') style.width = '100%'
    if (!height && variant === 'text') style.height = '1em'
    return style
  }

  return (
    <>
      {items.map(i => (
        <div
          key={i}
          className={`skeleton skeleton-${variant}`}
          style={getStyle()}
        />
      ))}
    </>
  )
}

export function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-card-header">
        <Skeleton variant="circular" width={40} height={40} />
        <div className="skeleton-card-title">
          <Skeleton width="60%" height={16} />
          <Skeleton width="40%" height={12} />
        </div>
      </div>
      <Skeleton height={60} variant="rectangular" />
      <div className="skeleton-card-actions">
        <Skeleton width={80} height={32} variant="rectangular" />
        <Skeleton width={80} height={32} variant="rectangular" />
      </div>
    </div>
  )
}

export function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <div className="skeleton-list">
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  )
}
