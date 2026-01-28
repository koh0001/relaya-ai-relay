import { useState, useEffect } from 'react'
import { relayApi } from '../api'
import { useAuth } from '../hooks/useAuth'
import type { Team, TeamRole } from '@relaya/shared'
import './TeamSettings.css'

interface TeamWithDetails extends Team {
  memberCount: number
  userRole: TeamRole
  projectCount: number
  members: Array<{
    userId: string
    role: TeamRole
    joinedAt: string
    nickname: string
  }>
}

export function TeamSettings() {
  const { token } = useAuth()
  const [teams, setTeams] = useState<TeamWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedTeam, setSelectedTeam] = useState<TeamWithDetails | null>(null)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newTeamName, setNewTeamName] = useState('')
  const [newTeamDesc, setNewTeamDesc] = useState('')

  const loadTeams = async () => {
    if (!token) return
    try {
      setLoading(true)
      const data = await relayApi.getTeams(token)
      setTeams(data as TeamWithDetails[])
      setError(null)
    } catch (err) {
      setError('팀 목록을 불러오는데 실패했습니다')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const loadTeamDetails = async (teamId: string) => {
    if (!token) return
    try {
      const data = await relayApi.getTeam(token, teamId)
      setSelectedTeam(data as TeamWithDetails)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    loadTeams()
  }, [token])

  const handleCreateTeam = async () => {
    if (!token || !newTeamName.trim()) return
    try {
      await relayApi.createTeam(token, newTeamName.trim(), newTeamDesc.trim() || undefined)
      setNewTeamName('')
      setNewTeamDesc('')
      setShowCreateForm(false)
      loadTeams()
    } catch (err) {
      setError('팀 생성에 실패했습니다')
      console.error(err)
    }
  }

  const handleDeleteTeam = async (teamId: string) => {
    if (!token) return
    if (!confirm('정말 이 팀을 삭제하시겠습니까?')) return
    try {
      await relayApi.deleteTeam(token, teamId)
      setSelectedTeam(null)
      loadTeams()
    } catch (err) {
      setError('팀 삭제에 실패했습니다')
      console.error(err)
    }
  }

  const handleRemoveMember = async (teamId: string, userId: string) => {
    if (!token) return
    if (!confirm('이 멤버를 팀에서 제외하시겠습니까?')) return
    try {
      await relayApi.removeTeamMember(token, teamId, userId)
      loadTeamDetails(teamId)
    } catch (err) {
      setError('멤버 제거에 실패했습니다')
      console.error(err)
    }
  }

  const handleRoleChange = async (teamId: string, userId: string, newRole: TeamRole) => {
    if (!token) return
    try {
      await relayApi.updateTeamMemberRole(token, teamId, userId, newRole)
      loadTeamDetails(teamId)
    } catch (err) {
      setError('역할 변경에 실패했습니다')
      console.error(err)
    }
  }

  const getRoleLabel = (role: TeamRole) => {
    switch (role) {
      case 'owner': return '소유자'
      case 'admin': return '관리자'
      case 'member': return '멤버'
    }
  }

  const getRoleColor = (role: TeamRole) => {
    switch (role) {
      case 'owner': return 'var(--accent-coral)'
      case 'admin': return 'var(--accent-lavender)'
      case 'member': return 'var(--text-tertiary)'
    }
  }

  if (loading) {
    return (
      <div className="team-settings">
        <div className="team-loading">팀 정보를 불러오는 중...</div>
      </div>
    )
  }

  // Team detail view
  if (selectedTeam) {
    const canManage = selectedTeam.userRole === 'owner' || selectedTeam.userRole === 'admin'
    const isOwner = selectedTeam.userRole === 'owner'

    return (
      <div className="team-settings">
        <div className="team-detail-header">
          <button className="back-btn-small" onClick={() => setSelectedTeam(null)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <h2>{selectedTeam.name}</h2>
          <span className="team-role-badge" style={{ background: getRoleColor(selectedTeam.userRole) }}>
            {getRoleLabel(selectedTeam.userRole)}
          </span>
        </div>

        {selectedTeam.description && (
          <p className="team-description">{selectedTeam.description}</p>
        )}

        <div className="team-stats">
          <div className="stat">
            <span className="stat-value">{selectedTeam.memberCount}</span>
            <span className="stat-label">멤버</span>
          </div>
          <div className="stat">
            <span className="stat-value">{selectedTeam.projectCount}</span>
            <span className="stat-label">프로젝트</span>
          </div>
        </div>

        <div className="member-section">
          <h3>멤버 목록</h3>
          <div className="member-list">
            {selectedTeam.members.map((member) => (
              <div key={member.userId} className="member-item">
                <div className="member-info">
                  <span className="member-name">{member.nickname}</span>
                  <span className="member-role" style={{ color: getRoleColor(member.role) }}>
                    {getRoleLabel(member.role)}
                  </span>
                </div>
                {canManage && member.role !== 'owner' && (
                  <div className="member-actions">
                    {isOwner && (
                      <select
                        value={member.role}
                        onChange={(e) => handleRoleChange(selectedTeam.id, member.userId, e.target.value as TeamRole)}
                        className="role-select"
                      >
                        <option value="member">멤버</option>
                        <option value="admin">관리자</option>
                      </select>
                    )}
                    <button
                      className="remove-btn"
                      onClick={() => handleRemoveMember(selectedTeam.id, member.userId)}
                      title="팀에서 제외"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {isOwner && (
          <button className="delete-team-btn" onClick={() => handleDeleteTeam(selectedTeam.id)}>
            팀 삭제
          </button>
        )}
      </div>
    )
  }

  // Team list view
  return (
    <div className="team-settings">
      <div className="team-header">
        <h2>내 팀</h2>
        <button className="create-team-btn" onClick={() => setShowCreateForm(true)}>
          + 새 팀
        </button>
      </div>

      {error && <div className="team-error">{error}</div>}

      {showCreateForm && (
        <div className="create-team-form">
          <input
            type="text"
            placeholder="팀 이름"
            value={newTeamName}
            onChange={(e) => setNewTeamName(e.target.value)}
            maxLength={50}
          />
          <textarea
            placeholder="팀 설명 (선택)"
            value={newTeamDesc}
            onChange={(e) => setNewTeamDesc(e.target.value)}
            maxLength={200}
            rows={2}
          />
          <div className="form-actions">
            <button className="cancel-btn" onClick={() => setShowCreateForm(false)}>
              취소
            </button>
            <button
              className="submit-btn"
              onClick={handleCreateTeam}
              disabled={!newTeamName.trim()}
            >
              생성
            </button>
          </div>
        </div>
      )}

      {teams.length === 0 ? (
        <div className="empty-teams">
          <div className="empty-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <p>아직 팀이 없습니다</p>
          <p className="empty-hint">새 팀을 만들어 프로젝트를 공유하세요</p>
        </div>
      ) : (
        <div className="team-list">
          {teams.map((team) => (
            <button
              key={team.id}
              className="team-card"
              onClick={() => loadTeamDetails(team.id)}
            >
              <div className="team-card-header">
                <span className="team-name">{team.name}</span>
                <span className="team-role" style={{ background: getRoleColor(team.userRole) }}>
                  {getRoleLabel(team.userRole)}
                </span>
              </div>
              {team.description && (
                <p className="team-card-desc">{team.description}</p>
              )}
              <div className="team-card-meta">
                <span>{team.memberCount} 멤버</span>
                <span>{team.projectCount} 프로젝트</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
