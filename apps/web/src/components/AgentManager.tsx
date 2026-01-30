import { useState, useEffect, useCallback } from 'react'
import { relayApi, AgentWithTeams, MasterTeam, KnownAgent } from '../api'
import { useAuth } from '../hooks/useAuth'
import { useAdminWebSocket, type AgentEvent } from '../hooks/useAdminWebSocket'
import './AgentManager.css'

export function AgentManager() {
  const { token } = useAuth()
  const [agents, setAgents] = useState<AgentWithTeams[]>([])
  const [teams, setTeams] = useState<MasterTeam[]>([])
  const [knownAgents, setKnownAgents] = useState<KnownAgent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedAgent, setSelectedAgent] = useState<AgentWithTeams | null>(null)
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [pinging, setPinging] = useState<string | null>(null)
  const [pingResult, setPingResult] = useState<{ agentId: string; latency: number } | null>(null)
  const [isCleaningUp, setIsCleaningUp] = useState(false)

  // Handle real-time agent events from WebSocket
  const handleAgentEvent = useCallback((event: AgentEvent) => {
    console.log('[AgentManager] Received agent event:', event)

    if (event.eventType === 'agent:connected' || event.eventType === 'agent:disconnected') {
      // Reload agent list when an agent connects or disconnects
      loadData()
    } else if (event.eventType === 'agent:status_changed') {
      // Update agent status in place
      setAgents(prev => prev.map(agent =>
        agent.agentId === event.agentId
          ? { ...agent, status: event.status }
          : agent
      ))
    }
  }, [])

  // Connect to admin WebSocket for real-time updates
  const { isConnected } = useAdminWebSocket({
    enabled: !!token,
    onAgentEvent: handleAgentEvent,
  })

  const loadData = async () => {
    if (!token) return
    try {
      setLoading(true)
      const [agentsData, teamsData, knownData] = await Promise.all([
        relayApi.getMasterAgents(token),
        relayApi.getMasterTeams(token),
        relayApi.getKnownAgents(token),
      ])
      setAgents(agentsData)
      setTeams(teamsData)
      setKnownAgents(knownData)
      setError(null)
    } catch (err) {
      setError('데이터를 불러오는데 실패했습니다')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [token])

  const handleAgentClick = (agent: AgentWithTeams) => {
    setSelectedAgent(agent)
    setSelectedTeamIds(agent.teams.map((t) => t.teamId))
  }

  const handleTeamToggle = (teamId: string) => {
    setSelectedTeamIds((prev) =>
      prev.includes(teamId)
        ? prev.filter((id) => id !== teamId)
        : [...prev, teamId]
    )
  }

  const handleSave = async () => {
    if (!token || !selectedAgent) return

    setSaving(true)
    try {
      await relayApi.updateAgentTeams(token, selectedAgent.agentId, selectedTeamIds)
      await loadData()
      setSelectedAgent(null)
    } catch (err) {
      setError('팀 할당에 실패했습니다')
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'online':
        return 'var(--admin-success, var(--success))'
      case 'busy':
        return 'var(--admin-warning, var(--warning))'
      default:
        return 'var(--admin-text-tertiary, var(--text-muted))'
    }
  }

  const getStatusLabel = (status: string): string => {
    switch (status) {
      case 'online':
        return '온라인'
      case 'busy':
        return '작업 중'
      default:
        return '오프라인'
    }
  }

  const handlePing = async (e: React.MouseEvent, agentId: string) => {
    e.stopPropagation()
    if (!token) return

    setPinging(agentId)
    setPingResult(null)
    try {
      const result = await relayApi.pingAgent(token, agentId)
      setPingResult({ agentId, latency: result.latency })
      setTimeout(() => setPingResult(null), 3000)
    } catch (err) {
      setError('핑 전송에 실패했습니다')
    } finally {
      setPinging(null)
    }
  }

  const handleKick = async (e: React.MouseEvent, agent: AgentWithTeams) => {
    e.stopPropagation()
    if (!token) return
    if (!confirm(`"${agent.name}" 에이전트의 연결을 종료하시겠습니까?`)) return

    try {
      await relayApi.kickAgent(token, agent.agentId, '관리자에 의해 연결 종료')
      await loadData()
    } catch (err) {
      setError('연결 종료에 실패했습니다')
    }
  }

  const handleCleanup = async () => {
    if (!token) return

    setIsCleaningUp(true)
    try {
      const result = await relayApi.cleanupAgents(token)
      if (result.removed > 0) {
        alert(`${result.removed}개의 stale 에이전트가 정리되었습니다.`)
        await loadData()
      } else {
        alert('정리할 stale 에이전트가 없습니다.')
      }
    } catch (err) {
      setError('정리에 실패했습니다')
      console.error(err)
    } finally {
      setIsCleaningUp(false)
    }
  }

  const handleRemoveAgent = async (agentId: string) => {
    if (!token) return
    if (!confirm(`에이전트 "${agentId}"를 삭제하시겠습니까?\n\n삭제하면 모든 팀 할당도 해제됩니다.`)) return

    try {
      await relayApi.removeAgent(token, agentId)
      await loadData()
    } catch (err) {
      setError('에이전트 삭제에 실패했습니다')
      console.error(err)
    }
  }

  if (loading) {
    return (
      <div className="agent-manager">
        <div className="agent-loading">에이전트 정보를 불러오는 중...</div>
      </div>
    )
  }

  return (
    <div className="agent-manager">
      <div className="agent-header">
        <h2>에이전트 관리</h2>
        <div className="header-actions">
          <span className={`ws-status ${isConnected ? 'connected' : 'disconnected'}`} title={isConnected ? '실시간 연결됨' : '연결 끊김'}>
            <span className="ws-dot" />
            {isConnected ? '실시간' : '오프라인'}
          </span>
          <button className="refresh-btn" onClick={loadData} title="새로고침">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
          </button>
        </div>
      </div>

      {error && <div className="agent-error">{error}</div>}

      {agents.length === 0 ? (
        <div className="empty-agents">
          <div className="empty-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4M12 8h.01" />
            </svg>
          </div>
          <p>연결된 에이전트가 없습니다</p>
          <p className="empty-hint">에이전트가 서버에 연결되면 여기에 표시됩니다</p>
        </div>
      ) : (
        <div className="agent-list">
          {agents.map((agent) => (
            <button
              key={agent.agentId}
              className={`agent-card ${selectedAgent?.agentId === agent.agentId ? 'selected' : ''}`}
              onClick={() => handleAgentClick(agent)}
            >
              <div className="agent-card-header">
                <span className="agent-name">{agent.name}</span>
                <span className="agent-status" style={{ color: getStatusColor(agent.status) }}>
                  {getStatusLabel(agent.status)}
                </span>
              </div>
              <div className="agent-teams">
                {agent.teams.length > 0 ? (
                  agent.teams.map((t) => (
                    <span key={t.teamId} className="team-badge">
                      {t.teamName}
                    </span>
                  ))
                ) : (
                  <span className="no-teams">팀 없음</span>
                )}
              </div>
              <div className="agent-controls">
                <button
                  className="control-btn ping-btn"
                  onClick={(e) => handlePing(e, agent.agentId)}
                  disabled={pinging === agent.agentId}
                  title="핑 전송"
                >
                  {pinging === agent.agentId ? '...' : pingResult?.agentId === agent.agentId ? `${pingResult.latency}ms` : '핑'}
                </button>
                <button
                  className="control-btn kick-btn"
                  onClick={(e) => handleKick(e, agent)}
                  title="연결 종료"
                >
                  종료
                </button>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Known Agents Section */}
      <div className="known-agents-section">
        <div className="known-agents-header">
          <h3>등록된 에이전트</h3>
          <button
            className="cleanup-btn"
            onClick={handleCleanup}
            disabled={isCleaningUp}
          >
            {isCleaningUp ? '정리 중...' : 'Stale 에이전트 정리'}
          </button>
        </div>

        {knownAgents.length === 0 ? (
          <p className="no-known-agents">등록된 에이전트가 없습니다</p>
        ) : (
          <div className="known-agents-list">
            {knownAgents.map((agent) => (
              <div key={agent.agentId} className="known-agent-item">
                <span className={`status-dot ${agent.status}`} />
                <span className="agent-name">{agent.name}</span>
                <span className="agent-meta">
                  마지막 접속: {new Date(agent.lastSeen).toLocaleString('ko-KR')}
                </span>
                <button
                  className="remove-btn"
                  onClick={() => handleRemoveAgent(agent.agentId)}
                  title="에이전트 삭제"
                >
                  삭제
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Team Assignment Modal */}
      {selectedAgent && (
        <div className="modal-overlay" onClick={() => setSelectedAgent(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>팀 할당: {selectedAgent.name}</h3>
              <button className="close-btn" onClick={() => setSelectedAgent(null)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="modal-body">
              {teams.length === 0 ? (
                <p className="no-teams-message">생성된 팀이 없습니다</p>
              ) : (
                <div className="team-checkboxes">
                  {teams.map((team) => (
                    <label key={team.id} className="team-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedTeamIds.includes(team.id)}
                        onChange={() => handleTeamToggle(team.id)}
                      />
                      <span className="team-checkbox-info">
                        <span className="team-checkbox-name">{team.name}</span>
                        {team.description && (
                          <span className="team-checkbox-desc">{team.description}</span>
                        )}
                        <span className="team-checkbox-meta">{team.memberCount} 멤버</span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setSelectedAgent(null)}>
                취소
              </button>
              <button className="save-btn" onClick={handleSave} disabled={saving}>
                {saving ? '저장 중...' : '저장'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
