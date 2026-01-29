import { useState } from 'react'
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

  const selectedAgent = agents.find(a => a.agentId === selectedAgentId)
  const onlineCount = agents.filter(a => a.status === 'online').length
  const otherAgents = agents.filter(a => a.agentId !== selectedAgentId)

  const handleSelect = (agentId: string | null) => {
    onSelect(agentId)
    setIsOpen(false)
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'online': return '온라인'
      case 'busy': return '작업 중'
      default: return '오프라인'
    }
  }

  return (
    <div className={`agent-selector ${disabled ? 'disabled' : ''}`}>
      <button
        className="agent-selector-trigger"
        onClick={() => !disabled && setIsOpen(true)}
        disabled={disabled}
      >
        <span className={`status-dot ${selectedAgent?.status || 'auto'}`} />
        <span className="trigger-text">
          {selectedAgent ? selectedAgent.name : `자동 (${onlineCount})`}
        </span>
        <svg className="trigger-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      {isOpen && (
        <div className="agent-modal-overlay" onClick={() => setIsOpen(false)}>
          <div className="agent-modal" onClick={e => e.stopPropagation()}>
            <div className="agent-modal-header">
              <h3>에이전트 선택</h3>
              <button className="agent-modal-close" onClick={() => setIsOpen(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="agent-modal-body">
              {/* 현재 연결된 에이전트 */}
              <div className="agent-section">
                <div className="agent-section-title">현재 연결</div>
                {selectedAgent ? (
                  <div className="agent-card current">
                    <div className="agent-card-info">
                      <span className={`status-dot ${selectedAgent.status}`} />
                      <span className="agent-card-name">{selectedAgent.name}</span>
                      <span className={`agent-card-status ${selectedAgent.status}`}>
                        {getStatusLabel(selectedAgent.status)}
                      </span>
                    </div>
                    {selectedAgent.teams.length > 0 && (
                      <div className="agent-card-teams">
                        {selectedAgent.teams.map(t => (
                          <span key={t.teamId} className="team-tag">{t.teamName}</span>
                        ))}
                      </div>
                    )}
                    <div className="agent-card-actions">
                      <span className="current-badge">연결됨</span>
                    </div>
                  </div>
                ) : (
                  <div className="agent-card auto-mode">
                    <div className="agent-card-info">
                      <span className="status-dot auto" />
                      <span className="agent-card-name">자동 선택 모드</span>
                    </div>
                    <div className="agent-card-description">
                      온라인 에이전트 중 자동으로 선택됩니다
                    </div>
                    <div className="agent-card-actions">
                      <span className="current-badge">활성</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 다른 에이전트 목록 */}
              <div className="agent-section">
                <div className="agent-section-title">
                  사용 가능한 에이전트 ({agents.length})
                </div>

                {/* 자동 선택 옵션 */}
                {selectedAgentId && (
                  <div className="agent-card">
                    <div className="agent-card-info">
                      <span className="status-dot auto" />
                      <span className="agent-card-name">자동 선택</span>
                      <span className="agent-card-status online">{onlineCount}개 온라인</span>
                    </div>
                    <div className="agent-card-description">
                      온라인 에이전트 중 자동 선택
                    </div>
                    <div className="agent-card-actions">
                      <button
                        className="connect-btn"
                        onClick={() => handleSelect(null)}
                      >
                        전환
                      </button>
                    </div>
                  </div>
                )}

                {/* 에이전트 목록 */}
                {otherAgents.length === 0 && !selectedAgentId ? (
                  <div className="no-agents">
                    다른 에이전트가 없습니다
                  </div>
                ) : (
                  otherAgents.map(agent => (
                    <div key={agent.agentId} className="agent-card">
                      <div className="agent-card-info">
                        <span className={`status-dot ${agent.status}`} />
                        <span className="agent-card-name">{agent.name}</span>
                        <span className={`agent-card-status ${agent.status}`}>
                          {getStatusLabel(agent.status)}
                        </span>
                      </div>
                      {agent.teams.length > 0 && (
                        <div className="agent-card-teams">
                          {agent.teams.map(t => (
                            <span key={t.teamId} className="team-tag">{t.teamName}</span>
                          ))}
                        </div>
                      )}
                      <div className="agent-card-actions">
                        <button
                          className="connect-btn"
                          onClick={() => handleSelect(agent.agentId)}
                          disabled={agent.status === 'offline'}
                        >
                          {agent.status === 'offline' ? '오프라인' : '연결'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
