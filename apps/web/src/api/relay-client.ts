import type { ChatSession, ChatMessage, SyncResponse } from '@relaya/shared'

const API_BASE = import.meta.env.VITE_RELAY_URL || 'http://localhost:3000'

export interface Agent {
  agentId: string
  status: 'online' | 'offline' | 'busy'
  capabilities: string[]
  connectedAt?: string
  currentJobId?: string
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

export const relayApi = {
  // Health check
  async health(): Promise<{ status: string; timestamp: string }> {
    const res = await fetch(`${API_BASE}/health`)
    return res.json()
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
  }
}
