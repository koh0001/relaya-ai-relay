# Relaya 향후 개선사항 구현 계획

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 단위 테스트, E2E 테스트, 성능 모니터링, 로깅 표준화, API 문서화 구현

**Architecture:** 기존 Fastify + React 아키텍처 위에 테스트/모니터링/문서화 레이어 추가

**Tech Stack:** Vitest, Playwright, Pino, Zod-to-OpenAPI, Web Vitals

---

## 📊 현재 상태

| 영역 | 현재 상태 | 목표 |
|------|-----------|------|
| 단위 테스트 | 7개 테스트 파일 (relay, agent, shared) | 전체 라우트/서비스 커버리지 |
| E2E 테스트 | 없음 | 주요 사용자 플로우 커버 |
| 성능 모니터링 | 없음 | Web Vitals 메트릭 수집 |
| 로깅 | console.log/error | 구조화된 Pino 로깅 |
| API 문서 | README만 존재 | OpenAPI 3.0 스펙 |

---

## Task 1: 단위 테스트 인프라 확장 🔴

**Files:**
- Modify: `apps/web/package.json`
- Create: `apps/web/vitest.config.ts`
- Create: `apps/web/tests/setup.ts`

**Step 1: Web 앱에 Vitest 설치**

```bash
pnpm --filter web add -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

**Step 2: vitest.config.ts 생성**

```typescript
// apps/web/vitest.config.ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    globals: true,
  },
})
```

**Step 3: 테스트 셋업 파일 생성**

```typescript
// apps/web/tests/setup.ts
import '@testing-library/jest-dom'
```

**Step 4: package.json에 테스트 스크립트 추가**

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage"
  }
}
```

**Step 5: 테스트 실행 확인**

Run: `pnpm --filter web test`
Expected: 테스트 환경 초기화 성공

**Step 6: Commit**

```bash
git add apps/web/
git commit -m "test(web): add vitest testing infrastructure"
```

**Checkpoint:** `pnpm --filter web test` 정상 실행

---

## Task 2: useAuth 훅 단위 테스트 🔴

**Files:**
- Create: `apps/web/tests/hooks/useAuth.test.ts`

**Step 1: 테스트 파일 생성**

```typescript
// apps/web/tests/hooks/useAuth.test.ts
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useAuth } from '../../src/hooks/useAuth'

describe('useAuth', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('should return null when no token is stored', () => {
    const { result } = renderHook(() => useAuth())
    expect(result.current.token).toBeNull()
    expect(result.current.isAuthenticated).toBe(false)
  })

  it('should decode valid token and return user info', () => {
    const payload = { userId: 'user-1', nickname: 'Test', role: 'user', createdAt: new Date().toISOString() }
    const token = btoa(JSON.stringify(payload))
    localStorage.setItem('relaya:user-token', token)

    const { result } = renderHook(() => useAuth())
    expect(result.current.userId).toBe('user-1')
    expect(result.current.nickname).toBe('Test')
    expect(result.current.isAuthenticated).toBe(true)
  })

  it('should handle invalid token gracefully', () => {
    localStorage.setItem('relaya:user-token', 'invalid-token')

    const { result } = renderHook(() => useAuth())
    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.userId).toBeNull()
  })

  it('should login and update state', () => {
    const { result } = renderHook(() => useAuth())
    const payload = { userId: 'user-2', nickname: 'New', role: 'admin', createdAt: new Date().toISOString() }
    const token = btoa(JSON.stringify(payload))

    act(() => {
      result.current.login(token)
    })

    expect(result.current.token).toBe(token)
    expect(result.current.isAdmin).toBe(true)
  })

  it('should logout and clear state', () => {
    const payload = { userId: 'user-1', nickname: 'Test', role: 'user', createdAt: new Date().toISOString() }
    const token = btoa(JSON.stringify(payload))
    localStorage.setItem('relaya:user-token', token)

    const { result } = renderHook(() => useAuth())

    act(() => {
      result.current.logout()
    })

    expect(result.current.token).toBeNull()
    expect(result.current.isAuthenticated).toBe(false)
  })
})
```

**Step 2: 테스트 실행**

Run: `pnpm --filter web test`
Expected: 5 tests PASS

**Step 3: Commit**

```bash
git add apps/web/tests/
git commit -m "test(web): add useAuth hook unit tests"
```

**Checkpoint:** useAuth 테스트 5개 모두 통과

---

## Task 3: Relay 라우트 테스트 추가 🔴

**Files:**
- Create: `apps/relay/tests/routes/agents.test.ts`
- Create: `apps/relay/tests/routes/health.test.ts`

**Step 1: 에이전트 라우트 테스트**

```typescript
// apps/relay/tests/routes/agents.test.ts
import { describe, it, expect, beforeEach } from 'vitest'
import { AgentRegistry } from '../../src/store/agent-registry'

describe('AgentRegistry', () => {
  let registry: AgentRegistry

  beforeEach(() => {
    registry = new AgentRegistry()
  })

  it('should return empty array when no agents registered', () => {
    expect(registry.listOnline()).toEqual([])
  })

  it('should register and list online agent', () => {
    const mockSocket = { send: () => {} } as any
    registry.register('agent-1', mockSocket, ['build', 'test'])

    const agents = registry.listOnline()
    expect(agents).toHaveLength(1)
    expect(agents[0].agentId).toBe('agent-1')
  })

  it('should remove agent on unregister', () => {
    const mockSocket = { send: () => {} } as any
    registry.register('agent-1', mockSocket, ['build'])
    registry.unregister('agent-1')

    expect(registry.listOnline()).toHaveLength(0)
  })

  it('should return undefined for non-existent agent', () => {
    expect(registry.get('non-existent')).toBeUndefined()
  })
})
```

**Step 2: 테스트 실행**

Run: `pnpm --filter relay test`
Expected: 모든 테스트 통과

**Step 3: Commit**

```bash
git add apps/relay/tests/
git commit -m "test(relay): add agent routes unit tests"
```

**Checkpoint:** relay 테스트 통과

---

## Task 4: E2E 테스트 설정 (Playwright) 🟡

**Files:**
- Modify: `package.json` (root)
- Create: `e2e/playwright.config.ts`
- Create: `e2e/tests/auth.spec.ts`

**Step 1: Playwright 설치**

```bash
pnpm add -D -w @playwright/test
npx playwright install chromium
```

**Step 2: Playwright 설정 파일**

```typescript
// e2e/playwright.config.ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'pnpm --filter web dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
})
```

**Step 3: 기본 인증 E2E 테스트**

```typescript
// e2e/tests/auth.spec.ts
import { test, expect } from '@playwright/test'

test.describe('Authentication', () => {
  test('should show login page for unauthenticated users', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: /로그인|login/i })).toBeVisible()
  })

  test('should allow master login on localhost', async ({ page }) => {
    await page.goto('/')

    // 마스터 계정 생성/로그인 폼이 표시되어야 함
    await expect(page.locator('input[type="text"]')).toBeVisible()
    await expect(page.locator('input[type="password"]')).toBeVisible()
  })
})
```

**Step 4: package.json 스크립트 추가**

```json
{
  "scripts": {
    "test:e2e": "playwright test --config e2e/playwright.config.ts"
  }
}
```

**Step 5: E2E 테스트 실행**

Run: `pnpm test:e2e`
Expected: 2 tests PASS

**Step 6: Commit**

```bash
git add e2e/ package.json
git commit -m "test(e2e): add Playwright E2E testing infrastructure"
```

**Checkpoint:** E2E 테스트 2개 통과

---

## Task 5: 구조화된 로깅 설정 (Pino) 🟡

**Files:**
- Create: `apps/relay/src/utils/logger.ts`
- Modify: `apps/relay/src/index.ts`

**Step 1: 로거 유틸리티 생성**

```typescript
// apps/relay/src/utils/logger.ts
import pino from 'pino'

const isDev = process.env.NODE_ENV !== 'production'

export const logger = pino({
  level: process.env.LOG_LEVEL || (isDev ? 'debug' : 'info'),
  transport: isDev
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'HH:MM:ss',
          ignore: 'pid,hostname',
        },
      }
    : undefined,
})

export function createChildLogger(name: string) {
  return logger.child({ module: name })
}
```

**Step 2: pino-pretty 설치**

```bash
pnpm --filter relay add pino-pretty
```

**Step 3: index.ts에서 로거 사용**

```typescript
// apps/relay/src/index.ts 상단에 추가
import { logger } from './utils/logger.js'

// Fastify 인스턴스 생성 시
const app = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
    transport: process.env.NODE_ENV !== 'production'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
  },
})
```

**Step 4: 테스트**

Run: `pnpm --filter relay dev`
Expected: 컬러화된 구조화 로그 출력

**Step 5: Commit**

```bash
git add apps/relay/src/utils/ apps/relay/src/index.ts apps/relay/package.json
git commit -m "feat(relay): add structured Pino logging"
```

**Checkpoint:** 개발 환경에서 구조화된 로그 출력 확인

---

## Task 6: 스토어 로깅 마이그레이션 🟡

**Files:**
- Modify: `apps/relay/src/store/auth-store.ts`
- Modify: `apps/relay/src/store/message-store.ts`
- Modify: `apps/relay/src/store/team-store.ts`

**Step 1: auth-store.ts 로깅 교체**

```typescript
// apps/relay/src/store/auth-store.ts 상단
import { createChildLogger } from '../utils/logger.js'

const log = createChildLogger('auth-store')

// console.log → log.info
// console.error → log.error
```

**Step 2: 각 스토어에 동일 패턴 적용**

- `message-store.ts`: `createChildLogger('message-store')`
- `team-store.ts`: `createChildLogger('team-store')`
- `project-store.ts`: `createChildLogger('project-store')`
- `config-store.ts`: `createChildLogger('config-store')`

**Step 3: 테스트**

Run: `pnpm --filter relay dev`
Expected: 모듈별 구조화된 로그 출력

**Step 4: Commit**

```bash
git add apps/relay/src/store/
git commit -m "refactor(relay): migrate stores to structured logging"
```

**Checkpoint:** 모든 스토어에서 구조화된 로그 출력

---

## Task 7: 성능 모니터링 (Web Vitals) 🟢

**Files:**
- Create: `apps/web/src/utils/performance.ts`
- Modify: `apps/web/src/main.tsx`

**Step 1: web-vitals 설치**

```bash
pnpm --filter web add web-vitals
```

**Step 2: 성능 모니터링 유틸리티**

```typescript
// apps/web/src/utils/performance.ts
import { onCLS, onFID, onFCP, onLCP, onTTFB, type Metric } from 'web-vitals'

function sendToAnalytics(metric: Metric) {
  // 개발 환경에서는 콘솔에 출력
  if (import.meta.env.DEV) {
    console.log(`[Web Vitals] ${metric.name}: ${metric.value}`)
    return
  }

  // 프로덕션에서는 서버로 전송 (향후 구현)
  // fetch('/api/metrics', {
  //   method: 'POST',
  //   body: JSON.stringify(metric),
  // })
}

export function initPerformanceMonitoring() {
  onCLS(sendToAnalytics)
  onFID(sendToAnalytics)
  onFCP(sendToAnalytics)
  onLCP(sendToAnalytics)
  onTTFB(sendToAnalytics)
}
```

**Step 3: main.tsx에서 초기화**

```typescript
// apps/web/src/main.tsx
import { initPerformanceMonitoring } from './utils/performance'

// 렌더링 후 호출
initPerformanceMonitoring()
```

**Step 4: 테스트**

Run: `pnpm --filter web dev`
Expected: 콘솔에 Web Vitals 메트릭 출력

**Step 5: Commit**

```bash
git add apps/web/src/utils/ apps/web/src/main.tsx apps/web/package.json
git commit -m "feat(web): add Web Vitals performance monitoring"
```

**Checkpoint:** 개발자 도구 콘솔에서 Web Vitals 확인

---

## Task 8: OpenAPI 스펙 생성 🟢

**Files:**
- Create: `apps/relay/src/openapi/spec.ts`
- Create: `docs/api/openapi.yaml`

**Step 1: zod-to-openapi 설치**

```bash
pnpm --filter relay add @asteasolutions/zod-to-openapi
```

**Step 2: OpenAPI 스펙 생성기**

```typescript
// apps/relay/src/openapi/spec.ts
import { OpenAPIRegistry, OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi'
import { z } from 'zod'

const registry = new OpenAPIRegistry()

// 기본 스키마 등록
registry.register('Agent', z.object({
  agentId: z.string(),
  status: z.enum(['online', 'offline', 'busy']),
  capabilities: z.array(z.string()),
  connectedAt: z.string().datetime().optional(),
}))

registry.register('Job', z.object({
  id: z.string(),
  agentId: z.string(),
  command: z.string(),
  status: z.enum(['pending', 'running', 'completed', 'failed']),
  createdAt: z.string().datetime(),
}))

// 엔드포인트 등록
registry.registerPath({
  method: 'get',
  path: '/health',
  summary: 'Health check',
  responses: {
    200: { description: 'Server is healthy' },
  },
})

registry.registerPath({
  method: 'get',
  path: '/agents',
  summary: 'List online agents',
  responses: {
    200: { description: 'List of agents' },
  },
})

// OpenAPI 문서 생성
const generator = new OpenApiGeneratorV3(registry.definitions)

export const openApiDocument = generator.generateDocument({
  openapi: '3.0.0',
  info: {
    title: 'Relaya API',
    version: '1.0.0',
    description: 'AI-powered remote development assistant API',
  },
  servers: [
    { url: 'http://localhost:3000', description: 'Development server' },
  ],
})
```

**Step 3: OpenAPI 엔드포인트 추가**

```typescript
// apps/relay/src/routes/openapi.ts
import type { FastifyInstance } from 'fastify'
import { openApiDocument } from '../openapi/spec.js'

export function openapiRoutes(app: FastifyInstance) {
  app.get('/openapi.json', async () => {
    return openApiDocument
  })
}
```

**Step 4: 테스트**

Run: `curl http://localhost:3000/openapi.json | jq .`
Expected: OpenAPI JSON 문서 출력

**Step 5: Commit**

```bash
git add apps/relay/src/openapi/ apps/relay/src/routes/openapi.ts
git commit -m "docs(api): add OpenAPI 3.0 specification"
```

**Checkpoint:** /openapi.json 엔드포인트 정상 응답

---

## 🔄 Git Commit Point (최종)

```bash
git add -A
git commit -m "feat: complete testing, logging, monitoring, and docs infrastructure

- Add Vitest testing for web app
- Add Playwright E2E testing
- Add Pino structured logging
- Add Web Vitals performance monitoring
- Add OpenAPI 3.0 specification"

git push origin master
```

---

## 📋 검증 체크리스트

### 단위 테스트
- [ ] `pnpm --filter web test` 통과
- [ ] `pnpm --filter relay test` 통과
- [ ] useAuth 훅 테스트 5개 통과

### E2E 테스트
- [ ] `pnpm test:e2e` 통과
- [ ] 인증 플로우 테스트 통과

### 로깅
- [ ] 개발 환경 pino-pretty 출력
- [ ] 모듈별 child logger 정상 동작

### 성능 모니터링
- [ ] Web Vitals 콘솔 출력

### API 문서
- [ ] /openapi.json 정상 응답

---

## Critical Files Summary

| 파일 | 변경 | 우선순위 |
|------|------|----------|
| apps/web/vitest.config.ts | 새 파일 | 🔴 |
| apps/web/tests/hooks/useAuth.test.ts | 새 파일 | 🔴 |
| apps/relay/tests/routes/agents.test.ts | 새 파일 | 🔴 |
| e2e/playwright.config.ts | 새 파일 | 🟡 |
| e2e/tests/auth.spec.ts | 새 파일 | 🟡 |
| apps/relay/src/utils/logger.ts | 새 파일 | 🟡 |
| apps/web/src/utils/performance.ts | 새 파일 | 🟢 |
| apps/relay/src/openapi/spec.ts | 새 파일 | 🟢 |

---

## 완료 조건

1. ✅ Web 앱 Vitest 테스트 환경 구축
2. ✅ useAuth 훅 단위 테스트 작성
3. ✅ Relay 라우트 테스트 추가
4. ✅ Playwright E2E 테스트 설정
5. ✅ Pino 구조화 로깅 도입
6. ✅ 스토어 로깅 마이그레이션
7. ✅ Web Vitals 성능 모니터링
8. ✅ OpenAPI 스펙 생성
