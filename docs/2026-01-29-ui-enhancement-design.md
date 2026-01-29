# UI 개선 및 테마 시스템 설계

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:writing-plans to create implementation plan.

**Goal:** 에이전트 스킬 관리 UI, 팔레트 테마 시스템, 마크다운 뷰어 구현

**Architecture:** React 컴포넌트 기반, CSS 변수 테마 시스템, WebSocket 스킬 동기화

**Tech Stack:** React 18, TypeScript, CSS Custom Properties, Prism.js

---

## 1. 에이전트 스킬 관리 모달

### 1.1 UI 구조

```
┌─ Agent Detail Modal ────────────────────────┐
│  [Avatar]  agent-name              [🔄 새로고침]
│            ● online                         │
├─ Tabs ──────────────────────────────────────┤
│  [Info]  [Skills]  [Teams]                  │
├─ Skills Content ────────────────────────────┤
│  ┌── Skill Item ───────────────────────┐    │
│  │ [✓] react-guide          workspace  │    │
│  │     React 컴포넌트 가이드            │    │
│  ├──────────────────────────────────────┤    │
│  │ [✓] typescript-guide     global     │    │
│  │     TypeScript 작성 규칙            │    │
│  ├──────────────────────────────────────┤    │
│  │ [ ] testing-guide        plugin:ci  │    │
│  │     테스트 작성 가이드 (비활성)      │    │
│  └──────────────────────────────────────┘    │
│                                              │
│  활성: 2개 / 전체: 3개                       │
└──────────────────────────────────────────────┘
```

### 1.2 기능 및 권한

| 기능 | 설명 | 권한 |
|------|------|------|
| 스킬 목록 조회 | 에이전트의 로드된 스킬 확인 | 모든 관리자 |
| 새로고침 | 에이전트에게 스킬 재스캔 요청 | 마스터 + 팀 관리자 |
| 스킬 토글 | 특정 스킬 활성화/비활성화 | 마스터 + 팀 관리자 |

### 1.3 API 엔드포인트

```typescript
// REST API
GET    /master/agents/:agentId/skills      // 스킬 목록 조회
POST   /master/agents/:agentId/skills/refresh  // 스킬 새로고침 요청
PATCH  /master/agents/:agentId/skills/:skillName  // 스킬 활성화/비활성화

// WebSocket 메시지
{ type: "skills_refresh", agentId: string }
{ type: "skills_toggle", agentId: string, skillName: string, enabled: boolean }
{ type: "skills_updated", agentId: string, skills: SkillInfo[] }
```

### 1.4 데이터 타입

```typescript
// packages/shared/src/types/skill.ts
export interface SkillInfo {
  name: string
  description?: string
  source: 'workspace' | 'global' | 'plugin'
  pluginName?: string
  enabled: boolean
  triggers?: string[]
  priority?: number
}

export interface AgentSkillsState {
  agentId: string
  skills: SkillInfo[]
  lastUpdated: string
}
```

---

## 2. 팔레트 테마 시스템

### 2.1 기본 팔레트 정의

```typescript
// packages/shared/src/types/theme.ts
export interface ThemePalette {
  id: string
  name: string
  primary: string
  secondary: string
  accent: string
}

export const PALETTES: Record<string, ThemePalette> = {
  coral: {
    id: 'coral',
    name: 'Coral',
    primary: '#ff8a80',
    secondary: '#b39ddb',
    accent: '#80cbc4'
  },
  lavender: {
    id: 'lavender',
    name: 'Lavender',
    primary: '#b39ddb',
    secondary: '#90caf9',
    accent: '#f48fb1'
  },
  mint: {
    id: 'mint',
    name: 'Mint',
    primary: '#80cbc4',
    secondary: '#a5d6a7',
    accent: '#ffcc80'
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset',
    primary: '#ffab91',
    secondary: '#ce93d8',
    accent: '#81d4fa'
  }
}

export interface UserThemePreferences {
  chatPalette: string        // 채팅 화면 팔레트 ID
  adminPalette: string       // 어드민 대시보드 팔레트 ID
  customPalette?: ThemePalette  // 사용자 정의 팔레트
  gradientEnabled: boolean   // 그라데이션 애니메이션 활성화
}
```

### 2.2 팔레트 선택 UI

**채팅 화면 - 헤더**:
```
┌─ ChatHeader ─────────────────────────────────┐
│  [🤖] BotName          [🎨] [⚙️]            │
└──────────────────────────────────────────────┘
                           ↓ 클릭
┌─ Palette Picker Dropdown ────────────────────┐
│  테마 선택                                    │
├──────────────────────────────────────────────┤
│  [●●●] Coral        ✓ 현재                   │
│  [●●●] Lavender                              │
│  [●●●] Mint                                  │
│  [●●●] Sunset                                │
├──────────────────────────────────────────────┤
│  [🎨] 커스텀 설정...                         │
└──────────────────────────────────────────────┘
```

**어드민 - 프로필 드롭다운**:
```
┌─ Profile Dropdown ───────────────────────────┐
│  👤 프로필                                   │
│  🎨 테마 설정                                │
│  ─────────────                               │
│  🚪 로그아웃                                 │
└──────────────────────────────────────────────┘
```

### 2.3 커스텀 팔레트 에디터

```
┌─ Custom Palette Editor ──────────────────────┐
│  나만의 테마 만들기                   [❌]   │
├──────────────────────────────────────────────┤
│  Primary    [███████] #ff8a80  [🎨 선택]    │
│  Secondary  [███████] #b39ddb  [🎨 선택]    │
│  Accent     [███████] #80cbc4  [🎨 선택]    │
├──────────────────────────────────────────────┤
│  ┌─ 미리보기 ──────────────────────────┐    │
│  │  (실시간 미리보기 영역)             │    │
│  └─────────────────────────────────────┘    │
├──────────────────────────────────────────────┤
│           [취소]        [저장]               │
└──────────────────────────────────────────────┘
```

### 2.4 CSS 변수 매핑

```css
/* 팔레트 → CSS 변수 자동 생성 */
:root[data-palette="coral"] {
  --primary: #ff8a80;
  --primary-soft: #ffb4ab;
  --primary-pale: #ffe8e5;
  --secondary: #b39ddb;
  --secondary-soft: #d1c4e9;
  --secondary-pale: #ede7f6;
  --accent: #80cbc4;
  --accent-soft: #b2dfdb;
  --accent-pale: #e0f2f1;
}
```

### 2.5 저장 위치

- localStorage: `relaya:theme:chat`, `relaya:theme:admin`, `relaya:theme:custom`
- 서버 동기화: 향후 확장 가능

---

## 3. 그라데이션 배경 애니메이션

### 3.1 효과 설명

- 채팅 화면 배경에 천천히 흐르는 그라데이션
- 팔레트의 Primary/Secondary/Accent 색상 기반
- 채도와 밝기가 미세하게 변화 (톤은 유지)
- 60초 주기로 부드럽게 순환

### 3.2 CSS 구현

```css
.chat-background {
  background: linear-gradient(
    -45deg,
    var(--primary-pale),
    var(--secondary-pale),
    var(--accent-pale),
    var(--primary-soft)
  );
  background-size: 400% 400%;
  animation: gradientFlow 60s ease infinite;
}

@keyframes gradientFlow {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

/* 비활성화 시 */
.chat-background.no-animation {
  animation: none;
  background-size: 100% 100%;
}
```

### 3.3 팔레트별 톤 유지

| 팔레트 | 그라데이션 톤 |
|--------|---------------|
| Coral | 따뜻한 핑크~피치 |
| Lavender | 보라~블루 |
| Mint | 청록~그린 |
| Sunset | 오렌지~핑크 |

---

## 4. 마크다운 뷰어 모달

### 4.1 트리거 조건

- 코드 블록이 10줄 이상인 경우
- 메시지 전체가 500자 이상인 경우
- 사용자가 "확대" 버튼 클릭 시

### 4.2 UI 구조

**메시지 버블 내**:
```
┌─ Message Bubble ────────────────────────┐
│  코드 블록 미리보기 (최대 5줄)          │
│  ```typescript                          │
│  function example() {                   │
│    // ...                               │
│  }                                      │
│  ```                                    │
│              [📖 전체 보기] [📋 복사]   │
└─────────────────────────────────────────┘
```

**모달 뷰어**:
```
┌─ Markdown Viewer Modal ─────────────────┐
│  [❌]                     [📋 복사]     │
├─────────────────────────────────────────┤
│  ┌─ Rendered Markdown ───────────────┐  │
│  │  (전체 내용 표시)                 │  │
│  │  - 구문 강조된 코드               │  │
│  │  - 테이블, 리스트 등 포맷팅       │  │
│  │  - 스크롤 가능                    │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

### 4.3 기능

| 기능 | 설명 |
|------|------|
| 구문 강조 | Prism.js 사용 |
| 복사 버튼 | 원본 마크다운 또는 코드만 복사 |
| 다크/라이트 | 현재 팔레트 테마에 맞춤 |
| 키보드 | ESC로 닫기 |

---

## 5. AgentSelector 테마 통합

### 5.1 현재 문제

AgentSelector가 하드코딩된 색상 사용 (`#2a2a3e` 등)

### 5.2 수정 방향

```css
/* 수정 전 */
.agent-selector-trigger {
  background: #2a2a3e;
  border: 1px solid #3d3d5c;
}

/* 수정 후 */
.agent-selector-trigger {
  background: var(--bg-input);
  border: 1px solid var(--border-soft);
  color: var(--text-primary);
}

.agent-dropdown {
  background: var(--bg-card);
  border: 1px solid var(--border-default);
  box-shadow: var(--shadow-lg);
}

.status-dot.online { background: var(--status-success); }
.status-dot.offline { background: var(--text-muted); }
.status-dot.busy { background: var(--status-warning); }
```

---

## 6. 파일 변경 목록

### 6.1 새 파일

| 경로 | 설명 |
|------|------|
| `packages/shared/src/types/theme.ts` | 테마/팔레트 타입 정의 |
| `packages/shared/src/types/skill.ts` | 스킬 관련 타입 정의 |
| `apps/web/src/components/AgentDetailModal.tsx` | 에이전트 상세 모달 |
| `apps/web/src/components/AgentDetailModal.css` | 모달 스타일 |
| `apps/web/src/components/PalettePicker.tsx` | 팔레트 선택기 |
| `apps/web/src/components/PalettePicker.css` | 선택기 스타일 |
| `apps/web/src/components/CustomPaletteEditor.tsx` | 커스텀 팔레트 에디터 |
| `apps/web/src/components/MarkdownViewer.tsx` | 마크다운 뷰어 모달 |
| `apps/web/src/components/MarkdownViewer.css` | 뷰어 스타일 |
| `apps/web/src/hooks/usePalette.ts` | 팔레트 관리 훅 |

### 6.2 수정 파일

| 경로 | 변경 내용 |
|------|----------|
| `apps/relay/src/routes/master.ts` | 스킬 관리 API 추가 |
| `apps/relay/src/ws/agent-gateway.ts` | 스킬 WebSocket 메시지 처리 |
| `apps/agent/src/skills/types.ts` | enabled 필드 추가 |
| `apps/agent/src/skills/skills-loader.ts` | 토글 기능 추가 |
| `apps/agent/src/client/relay-client.ts` | 스킬 메시지 핸들러 추가 |
| `apps/web/src/styles/global.css` | 팔레트 CSS 변수, 그라데이션 애니메이션 |
| `apps/web/src/components/AgentSelector.css` | CSS 변수 사용으로 변경 |
| `apps/web/src/components/AgentManager.tsx` | 상세 모달 연동 |
| `apps/web/src/components/ChatHeader.tsx` | 팔레트 선택 버튼 추가 |
| `apps/web/src/components/MessageBubble.tsx` | 마크다운 뷰어 버튼 추가 |
| `apps/web/src/pages/ChatScreen.css` | 그라데이션 배경 적용 |

---

## 7. 구현 우선순위

| # | 기능 | 우선순위 | 복잡도 |
|---|------|----------|--------|
| 1 | 팔레트 테마 시스템 (타입, 훅, CSS) | 🔴 높음 | 중간 |
| 2 | AgentSelector 테마 통합 | 🔴 높음 | 낮음 |
| 3 | 그라데이션 배경 애니메이션 | 🔴 높음 | 낮음 |
| 4 | 팔레트 선택 UI (채팅/어드민) | 🔴 높음 | 중간 |
| 5 | 에이전트 스킬 API & WebSocket | 🟡 중간 | 중간 |
| 6 | 에이전트 상세 모달 | 🟡 중간 | 중간 |
| 7 | 마크다운 뷰어 모달 | 🟡 중간 | 중간 |
| 8 | 커스텀 팔레트 에디터 | 🟢 낮음 | 높음 |

---

## 8. 검증 체크리스트

### 기능 테스트
- [ ] 팔레트 변경 시 전체 UI 색상 적용
- [ ] localStorage 저장/복원
- [ ] 그라데이션 애니메이션 동작
- [ ] 에이전트 스킬 목록 표시
- [ ] 스킬 새로고침/토글 동작
- [ ] 마크다운 뷰어 열기/닫기
- [ ] 코드 구문 강조

### 반응형 테스트
- [ ] 모바일 화면 팔레트 선택기
- [ ] 모바일 화면 마크다운 뷰어
- [ ] 태블릿 화면 에이전트 모달

### 접근성 테스트
- [ ] 키보드 네비게이션
- [ ] ESC 키로 모달 닫기
- [ ] 색상 대비 (WCAG AA)
