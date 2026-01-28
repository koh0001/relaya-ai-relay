import { useState, useRef, useEffect } from 'react'
import type { UserAgent } from '../api'
import './AgentSelector.css'

interface AgentSelectorProps {
  agents: UserAgent[]
  selectedAgentId: string | null
  onSelect: (agentId: string | null) => void
  disabled?: boolean
}

export function AgentSelector({ agents, selectedAgentId, onSelect, disabled }: AgentSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selectedAgent = agents.find(a => a.agentId === selectedAgentId)
  const onlineCount = agents.filter(a => a.status === 'online').length

  return (
    <div className={`agent-selector ${disabled ? 'disabled' : ''}`} ref={ref}>
      <button
        className="agent-selector-trigger"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
      >
        <span className={`status-dot ${selectedAgent?.status || 'auto'}`} />
        <span className="agent-name">
          {selectedAgent ? selectedAgent.name : `자동 (${onlineCount} 온라인)`}
        </span>
        <span className="chevron">{isOpen ? '▲' : '▼'}</span>
      </button>

      {isOpen && (
        <div className="agent-dropdown">
          <div
            className={`agent-option ${!selectedAgentId ? 'selected' : ''}`}
            onClick={() => { onSelect(null); setIsOpen(false) }}
          >
            <span className="status-dot auto" />
            <span>자동 선택</span>
            <span className="agent-meta">{onlineCount}개 온라인</span>
          </div>
          {agents.map(agent => (
            <div
              key={agent.agentId}
              className={`agent-option ${agent.agentId === selectedAgentId ? 'selected' : ''}`}
              onClick={() => { onSelect(agent.agentId); setIsOpen(false) }}
            >
              <span className={`status-dot ${agent.status}`} />
              <span>{agent.name}</span>
              <span className="agent-meta">{agent.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
