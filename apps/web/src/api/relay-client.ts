import type { ChatSession, ChatMessage, SyncResponse, Invite, User, JoinResponse, CreateInviteResponse, Choice, Project, PermissionConfig, ProjectSource, Team, TeamRole } from '@relaya/shared'

/**
 * API 베이스 URL 결정
 * - VITE_RELAY_URL 환경변수가 설정되면 사용
 * - 프론트엔드 포트(5173, 4173)인 경우 포트 4000으로 변경
 * - 그 외에는 현재 origin 사용 (백엔드가 같은 서버에서 서빙되는 경우)
 */
function getApiBase(): string {
  // 환경변수로 명시적 설정된 경우
  if (import.meta.env.VITE_RELAY_URL) {
    return import.meta.env.VITE_RELAY_URL
  }

  if (typeof window !== 'undefined') {
    const { protocol, hostname, port } = window.location

    // 프론트엔드 dev server 포트인 경우 (5173: dev, 4173: preview)
    // 백엔드 포트 4000으로 변경
    if (port === '5173' || port === '4173') {
      return `${protocol}//${hostname}:4000`
    }

    // 포트가 없거나 80/443인 경우 origin 그대로 사용
    // (nginx 등으로 프록시되어 있다고 가정)
    return window.location.origin
  }

  // SSR 등 window 없는 환경
  return 'http://localhost:4000'
}

const API_BASE = getApiBase()

// Export for debugging purposes
export function getApiBaseUrl(): string {
  return API_BASE
}

export interface ChatResponse {
  userMessage: ChatMessage
  botMessage: ChatMessage
}

export interface CommandResponse {
  content: string
  choices?: Choice[]
}

export interface Agent {
  agentId: string
  status: 'online' | 'offline' | 'busy'
  capabilities: string[]
  connectedAt?: string
  currentJobId?: string
}

export interface AgentWithTeams {
  agentId: string
  name: string
  status: 'online' | 'offline' | 'busy'
  teams: Array<{
    teamId: string
    teamName: string
    assignedAt: string
  }>
}

export interface MasterTeam {
  id: string
  name: string
  description?: string
  memberCount: number
}

export interface MasterProject {
  id: string
  name: string
  description?: string
  teamId?: string
  teamName?: string
  agentId?: string
  agentStatus?: 'online' | 'offline' | 'busy'
  source: ProjectSource
  permissions?: PermissionConfig
  createdAt: string
  createdBy: string
  updatedAt: string
}

export interface CreateProjectInput {
  name: string
  description?: string
  teamId?: string
  agentId?: string
  source: ProjectSource
  permissions?: PermissionConfig
}

export interface UpdateProjectInput {
  name?: string
  description?: string
  teamId?: string
  agentId?: string
  source?: ProjectSource
  permissions?: PermissionConfig
}

export interface Job {
  id: string
  agentId: string
  projectId: string
  commandId: string
  args: string[]
  status: 'pending' | 'running' | 'succeeded' | 'failed' | 'cancelled'
  createdAt: string
  startedAt?: string
  completedAt?: string
  exitCode?: number
  error?: string
}

export interface CreateJobRequest {
  agentId: string
  projectId: string
  commandId: string
  args?: string[]
}

export interface SetupStatus {
  needsSetup: boolean
  hasAdmin: boolean
}

export interface UserAgent {
  agentId: string
  name: string
  status: 'online' | 'offline' | 'busy'
  teams: Array<{ teamId: string; teamName: string }>
}

export interface KnownAgent {
  agentId: string
  name: string
  firstSeen: string
  lastSeen: string
  status: 'online' | 'offline'
}

export interface AgentToken {
  token: string
  tokenPreview: string
  name: string
  createdAt: string
  createdBy: string
  lastUsedAt?: string
  lastUsedBy?: string
  expiresAt?: string
  revokedAt?: string
  usageCount: number
  isActive: boolean
}

export interface AgentInvite {
  code: string
  createdAt: string
  createdBy: string
  expiresAt?: string
  usedAt?: string
  usedBy?: string
}

export interface ServerSettings {
  corsOrigins: string[]
  webBaseUrl: string
  allowedHosts: string[]
}

export const relayApi = {
  // Health check
  async health(): Promise<{ status: string; timestamp: string }> {
    const res = await fetch(`${API_BASE}/health`)
    return res.json()
  },

  // Setup methods
  async getSetupStatus(): Promise<SetupStatus> {
    const res = await fetch(`${API_BASE}/setup/status`)
    if (!res.ok) {
      // If endpoint doesn't exist, assume setup is complete
      return { needsSetup: false, hasAdmin: true }
    }
    return res.json()
  },

  async setupAdmin(setupKey: string, nickname: string): Promise<JoinResponse> {
    const res = await fetch(`${API_BASE}/setup/admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ setupKey, nickname }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to setup admin')
    }
    return res.json()
  },

  async saveAIConfig(token: string, apiKey: string): Promise<void> {
    const res = await fetch(`${API_BASE}/admin/config/ai`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ apiKey }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to save AI config')
    }
  },

  // Get all online agents
  async getAgents(): Promise<Agent[]> {
    const res = await fetch(`${API_BASE}/agents`)
    return res.json()
  },

  // Get agent by ID
  async getAgent(agentId: string): Promise<Agent | null> {
    const res = await fetch(`${API_BASE}/agents/${agentId}`)
    if (res.status === 404) return null
    return res.json()
  },

  // Create a new job
  async createJob(request: CreateJobRequest): Promise<Job> {
    const res = await fetch(`${API_BASE}/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to create job')
    }
    return res.json()
  },

  // Get all jobs
  async getJobs(): Promise<Job[]> {
    const res = await fetch(`${API_BASE}/jobs`)
    return res.json()
  },

  // Get job by ID
  async getJob(jobId: string): Promise<Job | null> {
    const res = await fetch(`${API_BASE}/jobs/${jobId}`)
    if (res.status === 404) return null
    return res.json()
  },

  // Poll job status until complete
  async waitForJob(jobId: string, onUpdate?: (job: Job) => void): Promise<Job> {
    const poll = async (): Promise<Job> => {
      const job = await this.getJob(jobId)
      if (!job) throw new Error('Job not found')

      onUpdate?.(job)

      if (['succeeded', 'failed', 'cancelled'].includes(job.status)) {
        return job
      }

      await new Promise(resolve => setTimeout(resolve, 500))
      return poll()
    }
    return poll()
  },

  // Session management
  async createSession(token: string, botId: string): Promise<ChatSession> {
    const res = await fetch(`${API_BASE}/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ botId }),
    })
    if (!res.ok) throw new Error('Failed to create session')
    return res.json()
  },

  async getSessions(token: string): Promise<ChatSession[]> {
    const res = await fetch(`${API_BASE}/sessions`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get sessions')
    return res.json()
  },

  async getMessages(token: string, sessionId: string): Promise<ChatMessage[]> {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/messages`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get messages')
    return res.json()
  },

  async syncMessages(token: string, sessionId: string, messages: ChatMessage[]): Promise<SyncResponse> {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ sessionId, messages }),
    })
    if (!res.ok) throw new Error('Failed to sync messages')
    return res.json()
  },

  // Auth methods
  async validateInvite(code: string): Promise<{ valid: boolean; expiresAt?: string; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/invites/${code}`)
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: 'unknown_error' }))
        return { valid: false, error: error.error || error.message || 'server_error' }
      }
      return res.json()
    } catch (err) {
      // Network or CORS error
      console.error('Invite validation error:', err)
      return {
        valid: false,
        error: err instanceof Error && err.message.includes('fetch')
          ? 'network_error'
          : 'connection_error'
      }
    }
  },

  async joinWithInvite(inviteCode: string, nickname: string): Promise<JoinResponse> {
    const res = await fetch(`${API_BASE}/auth/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inviteCode, nickname }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to join')
    }
    return res.json()
  },

  async registerAdmin(apiKey: string, nickname: string): Promise<JoinResponse> {
    const res = await fetch(`${API_BASE}/admin/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, nickname }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to register admin')
    }
    return res.json()
  },

  async getMe(token: string): Promise<{ userId: string; nickname: string; role: 'user' | 'admin' }> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get user info')
    return res.json()
  },

  // Admin methods
  async createInvite(token: string, expiresInDays?: number, maxUses?: number): Promise<CreateInviteResponse> {
    const res = await fetch(`${API_BASE}/admin/invites`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ expiresInDays, maxUses }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to create invite')
    }
    return res.json()
  },

  async getInvites(token: string): Promise<Invite[]> {
    const res = await fetch(`${API_BASE}/admin/invites`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get invites')
    return res.json()
  },

  async deactivateInvite(token: string, code: string): Promise<void> {
    const res = await fetch(`${API_BASE}/admin/invites/${code}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to deactivate invite')
  },

  async getUsers(token: string): Promise<User[]> {
    const res = await fetch(`${API_BASE}/admin/users`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get users')
    return res.json()
  },

  async updateUserRole(token: string, userId: string, role: 'user' | 'admin'): Promise<User> {
    const res = await fetch(`${API_BASE}/admin/users/${userId}/role`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ role }),
    })
    if (!res.ok) throw new Error('Failed to update user role')
    return res.json()
  },

  // Chat with AI
  async sendChat(
    token: string,
    sessionId: string,
    message: string,
    botId?: string,
    style?: string,
    customName?: string,
    agentId?: string | null
  ): Promise<ChatResponse> {
    const res = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ sessionId, message, botId, style, customName, agentId }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to send chat')
    }
    return res.json()
  },

  async getChatStatus(token: string): Promise<{ claude: boolean }> {
    const res = await fetch(`${API_BASE}/chat/status`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get chat status')
    return res.json()
  },

  async getAIStatus(token: string): Promise<{ aiEnabled: boolean; source: string; commandMode: boolean }> {
    const res = await fetch(`${API_BASE}/chat/status`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get AI status')
    return res.json()
  },

  // Send command (from choice selection)
  async sendCommand(token: string, sessionId: string, command: string, botId?: string): Promise<ChatResponse> {
    const res = await fetch(`${API_BASE}/chat/command`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ sessionId, command, botId }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to send command')
    }
    return res.json()
  },

  // Project management
  async getProjects(): Promise<Project[]> {
    const res = await fetch(`${API_BASE}/projects`)
    if (!res.ok) throw new Error('Failed to get projects')
    return res.json()
  },

  async getProject(id: string): Promise<Project | null> {
    const res = await fetch(`${API_BASE}/projects/${id}`)
    if (res.status === 404) return null
    if (!res.ok) throw new Error('Failed to get project')
    return res.json()
  },

  async createProject(project: { id: string; name: string; source: ProjectSource; permissions?: PermissionConfig }): Promise<Project> {
    const res = await fetch(`${API_BASE}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(project),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to create project')
    }
    return res.json()
  },

  async updateProject(id: string, updates: { name?: string; source?: ProjectSource }): Promise<Project> {
    const res = await fetch(`${API_BASE}/projects/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to update project')
    }
    return res.json()
  },

  async updateProjectPermissions(id: string, permissions: PermissionConfig): Promise<Project> {
    const res = await fetch(`${API_BASE}/projects/${id}/permissions`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissions }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to update permissions')
    }
    return res.json()
  },

  async deleteProject(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/projects/${id}`, {
      method: 'DELETE',
    })
    if (!res.ok && res.status !== 204) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to delete project')
    }
  },

  async getDefaultPermissions(): Promise<PermissionConfig> {
    const res = await fetch(`${API_BASE}/projects/defaults/permissions`)
    if (!res.ok) throw new Error('Failed to get default permissions')
    return res.json()
  },

  // Team management
  async getTeams(token: string): Promise<(Team & { memberCount: number; userRole: TeamRole; projectCount: number })[]> {
    const res = await fetch(`${API_BASE}/teams`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get teams')
    return res.json()
  },

  async getTeam(token: string, teamId: string): Promise<Team & { memberCount: number; userRole: TeamRole; projectCount: number }> {
    const res = await fetch(`${API_BASE}/teams/${teamId}`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get team')
    return res.json()
  },

  async createTeam(token: string, name: string, description?: string): Promise<Team> {
    const res = await fetch(`${API_BASE}/teams`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ name, description }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to create team')
    }
    return res.json()
  },

  async updateTeam(token: string, teamId: string, updates: { name?: string; description?: string }): Promise<Team> {
    const res = await fetch(`${API_BASE}/teams/${teamId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(updates),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to update team')
    }
    return res.json()
  },

  async deleteTeam(token: string, teamId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/teams/${teamId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok && res.status !== 204) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to delete team')
    }
  },

  async addTeamMember(token: string, teamId: string, userId: string, role: TeamRole = 'member'): Promise<Team> {
    const res = await fetch(`${API_BASE}/teams/${teamId}/members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ userId, role }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to add team member')
    }
    return res.json()
  },

  async removeTeamMember(token: string, teamId: string, userId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/teams/${teamId}/members/${userId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok && res.status !== 204) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to remove team member')
    }
  },

  async updateTeamMemberRole(token: string, teamId: string, userId: string, role: TeamRole): Promise<Team> {
    const res = await fetch(`${API_BASE}/teams/${teamId}/members/${userId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ role }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to update member role')
    }
    return res.json()
  },

  async getTeamProjects(token: string, teamId: string): Promise<Project[]> {
    const res = await fetch(`${API_BASE}/teams/${teamId}/projects`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get team projects')
    return res.json()
  },

  // Master authentication
  async getMasterStatus(): Promise<{ hasMaster: boolean; isSetupComplete: boolean; canSetup: boolean; isLocalhost: boolean }> {
    const res = await fetch(`${API_BASE}/master/status`)
    if (!res.ok) return { hasMaster: false, isSetupComplete: false, canSetup: false, isLocalhost: false }
    return res.json()
  },

  async registerMaster(username: string, password: string, nickname: string): Promise<JoinResponse> {
    const res = await fetch(`${API_BASE}/master/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, nickname }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to register master')
    }
    return res.json()
  },

  async loginMaster(username: string, password: string): Promise<JoinResponse & { mustChangePassword?: boolean; currentUsername?: string }> {
    const res = await fetch(`${API_BASE}/master/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to login')
    }
    return res.json()
  },

  async changeMasterPassword(
    currentUsername: string,
    currentPassword: string,
    newUsername: string,
    newPassword: string,
    newNickname?: string
  ): Promise<JoinResponse> {
    const res = await fetch(`${API_BASE}/master/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentUsername, currentPassword, newUsername, newPassword, newNickname }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to change password')
    }
    return res.json()
  },

  // Master-only: Agent management
  async getMasterAgents(token: string): Promise<AgentWithTeams[]> {
    const res = await fetch(`${API_BASE}/master/agents`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get agents')
    return res.json()
  },

  async getMasterTeams(token: string): Promise<MasterTeam[]> {
    const res = await fetch(`${API_BASE}/master/teams`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get teams')
    return res.json()
  },

  async updateAgentTeams(token: string, agentId: string, teamIds: string[]): Promise<{ agentId: string; teams: Array<{ teamId: string; teamName: string }> }> {
    const res = await fetch(`${API_BASE}/master/agents/${agentId}/teams`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ teamIds }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to update agent teams')
    }
    return res.json()
  },

  // Master-only: Project management
  async getMasterProjects(token: string): Promise<MasterProject[]> {
    const res = await fetch(`${API_BASE}/master/projects`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get projects')
    return res.json()
  },

  async createMasterProject(token: string, data: CreateProjectInput): Promise<MasterProject> {
    const res = await fetch(`${API_BASE}/master/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to create project')
    }
    return res.json()
  },

  async updateMasterProject(token: string, id: string, data: UpdateProjectInput): Promise<MasterProject> {
    const res = await fetch(`${API_BASE}/master/projects/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to update project')
    }
    return res.json()
  },

  async deleteMasterProject(token: string, id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/master/projects/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to delete project')
    }
  },

  async setProjectAgent(token: string, projectId: string, agentId: string | null): Promise<MasterProject> {
    const res = await fetch(`${API_BASE}/master/projects/${projectId}/agent`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ agentId }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to set project agent')
    }
    return res.json()
  },

  // Master-only: Agent control
  async pingAgent(token: string, agentId: string): Promise<{ success: boolean; latency: number }> {
    const res = await fetch(`${API_BASE}/master/agents/${agentId}/ping`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to ping agent')
    }
    return res.json()
  },

  async kickAgent(token: string, agentId: string, reason?: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/master/agents/${agentId}/kick`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ reason }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to kick agent')
    }
    return res.json()
  },

  // Master-only: Known agents management
  async getKnownAgents(token: string): Promise<KnownAgent[]> {
    const res = await fetch(`${API_BASE}/master/agents/known`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get known agents')
    return res.json()
  },

  async cleanupAgents(token: string): Promise<{ removed: number; details: string[] }> {
    const res = await fetch(`${API_BASE}/master/agents/cleanup`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to cleanup agents')
    return res.json()
  },

  async removeAgent(token: string, agentId: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/master/agents/${encodeURIComponent(agentId)}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to remove agent')
    return res.json()
  },

  // User's team agents
  async getUserAgents(token: string): Promise<UserAgent[]> {
    const res = await fetch(`${API_BASE}/user/agents`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get user agents')
    return res.json()
  },

  // ─────────────────────────────────────────────────────────────
  // Master-only: Token management
  // ─────────────────────────────────────────────────────────────

  async getTokens(token: string): Promise<AgentToken[]> {
    const res = await fetch(`${API_BASE}/master/tokens`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get tokens')
    return res.json()
  },

  async createToken(token: string, name: string, expiresInDays?: number): Promise<{ success: boolean; token: string; name: string; createdAt: string; expiresAt?: string }> {
    const res = await fetch(`${API_BASE}/master/tokens`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, expiresInDays }),
    })
    if (!res.ok) throw new Error('Failed to create token')
    return res.json()
  },

  async revokeToken(token: string, tokenPrefix: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/master/tokens/${encodeURIComponent(tokenPrefix)}/revoke`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to revoke token')
    return res.json()
  },

  async deleteToken(token: string, tokenPrefix: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/master/tokens/${encodeURIComponent(tokenPrefix)}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to delete token')
    return res.json()
  },

  // ─────────────────────────────────────────────────────────────
  // Master-only: Agent invite management
  // ─────────────────────────────────────────────────────────────

  async getAgentInvites(token: string): Promise<AgentInvite[]> {
    const res = await fetch(`${API_BASE}/master/invites`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get agent invites')
    return res.json()
  },

  async createAgentInvite(token: string, expiresInMinutes?: number): Promise<{ success: boolean; code: string; expiresAt: string; message: string }> {
    const res = await fetch(`${API_BASE}/master/invites`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ expiresInMinutes }),
    })
    if (!res.ok) throw new Error('Failed to create invite')
    return res.json()
  },

  async deleteAgentInvite(token: string, code: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/master/invites/${encodeURIComponent(code)}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to delete invite')
    return res.json()
  },

  // ─────────────────────────────────────────────────────────────
  // Server settings (public)
  // ─────────────────────────────────────────────────────────────

  async getWebBaseUrl(): Promise<{ webBaseUrl: string }> {
    const res = await fetch(`${API_BASE}/server/web-base-url`)
    if (!res.ok) throw new Error('Failed to get web base URL')
    return res.json()
  },

  // ─────────────────────────────────────────────────────────────
  // Master-only: Server settings management
  // ─────────────────────────────────────────────────────────────

  async getServerSettings(token: string): Promise<{
    settings: ServerSettings
    envOverrides: { corsOrigins: boolean; webBaseUrl: boolean }
    message?: string
  }> {
    const res = await fetch(`${API_BASE}/server/settings`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to get server settings')
    return res.json()
  },

  async updateServerSettings(token: string, settings: Partial<ServerSettings>): Promise<{
    settings: ServerSettings
    envOverrides: { corsOrigins: boolean; webBaseUrl: boolean }
    message?: string
  }> {
    const res = await fetch(`${API_BASE}/server/settings`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(settings),
    })
    if (!res.ok) throw new Error('Failed to update server settings')
    return res.json()
  },

  async addCorsOrigin(token: string, origin: string): Promise<{ settings: ServerSettings }> {
    const res = await fetch(`${API_BASE}/server/settings/cors`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ value: origin }),
    })
    if (!res.ok) throw new Error('Failed to add CORS origin')
    return res.json()
  },

  async removeCorsOrigin(token: string, origin: string): Promise<{ settings: ServerSettings }> {
    const res = await fetch(`${API_BASE}/server/settings/cors/${encodeURIComponent(origin)}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to remove CORS origin')
    return res.json()
  },

  async addAllowedHost(token: string, host: string): Promise<{ settings: ServerSettings }> {
    const res = await fetch(`${API_BASE}/server/settings/hosts`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ value: host }),
    })
    if (!res.ok) throw new Error('Failed to add allowed host')
    return res.json()
  },

  async removeAllowedHost(token: string, host: string): Promise<{ settings: ServerSettings }> {
    const res = await fetch(`${API_BASE}/server/settings/hosts/${encodeURIComponent(host)}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Failed to remove allowed host')
    return res.json()
  },

  async updateWebBaseUrl(token: string, webBaseUrl: string): Promise<{
    settings: ServerSettings
    message?: string
  }> {
    const res = await fetch(`${API_BASE}/server/settings/webBaseUrl`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ webBaseUrl }),
    })
    if (!res.ok) throw new Error('Failed to update web base URL')
    return res.json()
  },
}
