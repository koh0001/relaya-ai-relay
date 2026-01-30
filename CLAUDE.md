# Relaya AI Relay

## 프로젝트 개요

Relaya는 **Claude Code 원격 제어 시스템**입니다.

웹 채팅 인터페이스를 통해 명령을 전달하면, 원격 에이전트가 Claude Code를 실행하여 개발 작업을 수행합니다.

### 핵심 아키텍처

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│    Web UI       │────▶│   Relay Server  │────▶│  Agent Server   │
│  (채팅 입력)     │     │  (메시지 분류)   │     │  (Claude Code)  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

### 메시지 처리 흐름

| 입력 타입 | 처리 방식 |
|-----------|-----------|
| 슬래시 명령 (`/build`, `/test`) | CommandRunner로 빠른 실행 |
| 일반 메시지 ("버그 고쳐줘") | ClaudeCodeRunner로 AI 작업 |

## 슬래시 명령어

### 빌드/테스트
- `/build` - 프로젝트 빌드
- `/test` - 테스트 실행
- `/lint` - 린트 검사
- `/format` - 코드 포맷팅
- `/typecheck` - 타입 체크

### Git (읽기 전용)
- `/status` - 변경사항 확인
- `/diff` - 변경 내용 비교

### 프로젝트 정보
- `/files` - 파일 목록
- `/tree` - 디렉토리 구조
- `/info` - 프로젝트 정보

## 기술 스택

- **Backend**: Fastify 4.x, TypeScript 5.3
- **Frontend**: React 18, Vite, TypeScript
- **AI**: Claude Code SDK (`@anthropic-ai/claude-agent-sdk`)
- **Database**: File-based JSON storage (./data/)
- **Communication**: WebSocket, REST API
- **Package Manager**: pnpm (monorepo)

## 프로젝트 구조

```
relaya-ai-relay/
├── apps/
│   ├── relay/          # 릴레이 서버 (메시지 분류 & 라우팅)
│   ├── web/            # 웹 채팅 인터페이스
│   └── agent/          # 에이전트 (Claude Code 실행)
├── packages/
│   └── shared/         # 공통 타입 및 유틸리티
└── data/               # 런타임 데이터 (gitignored)
```

## 주요 명령어

```bash
# 개발 서버 실행
pnpm relay:dev    # 릴레이 서버 (포트 4000)
pnpm web:dev      # 웹 서버 (포트 5173)
pnpm agent:dev    # 에이전트

# 에이전트 설정
pnpm agent:setup  # 에이전트 초기 설정 스크립트
pnpm agent:dev register <초대코드>  # 에이전트 등록

# 빌드
pnpm build        # 전체 빌드
pnpm web:build    # 웹만 빌드

# 테스트
pnpm test         # 전체 테스트 실행
pnpm --filter relay test:watch  # 릴레이 테스트 감시 모드

# 타입 체크
pnpm typecheck    # 전체 타입 체크
pnpm lint         # typecheck alias

# 포맷팅
pnpm format       # 코드 포맷팅 (Prettier)

# 프리뷰
pnpm --filter web preview  # 프로덕션 빌드 미리보기
```

## 요구사항

- **Node.js**: >= 20.0.0
- **패키지 매니저**: pnpm

## 환경 변수 (.env)

```env
PORT=4000                    # 릴레이 서버 포트
HOST=0.0.0.0                 # 바인딩 호스트
CORS_ORIGINS=http://localhost:5173,http://your-domain.com:5173
AGENT_TOKEN=your-token       # 에이전트 인증 토큰
DATA_DIR=./data              # 데이터 저장 디렉토리
```

## 용어 정의

- **릴레이 서버**: 사용자 메시지를 분류하고 에이전트로 라우팅
- **에이전트 서버**: 워크스페이스에서 Claude Code를 실행하는 클라이언트
- **CommandRunner**: 슬래시 명령어를 빠르게 실행
- **ClaudeCodeRunner**: AI 기반 개발 작업 처리

## API 엔드포인트

- `GET /health` - 서버 상태 확인
- `POST /auth/login` - 로그인
- `POST /invite/validate` - 초대 코드 검증
- `WS /ws/agent` - 에이전트 WebSocket 연결

## CSS 디자인 시스템

`apps/web/src/styles/global.css`에 3단계 토큰 계층 구조 사용:

| Layer | 용도 | 예시 |
|-------|------|------|
| Primitive | 원시 값 | `--color-coral-400`, `--space-4` |
| Semantic | 의미적 토큰 | `--primary`, `--text-dark`, `--bg-card` |
| Component | 컴포넌트별 | `--btn-primary-bg`, `--ai-bubble` |

### 테마 토큰 (Semantic)
- **배경**: `--bg-cream`, `--bg-soft`, `--bg-card`, `--bg-input`
- **텍스트**: `--text-dark`, `--text-medium`, `--text-light`, `--text-muted`
- **브랜드**: `--primary`, `--secondary`, `--mint`
- **상태**: `--success`, `--warning`, `--error`, `--info`
- **테두리**: `--border-soft`, `--border-medium`

## 보안

### Denylist (파일 접근 제한)
- `.env`, `.env.*` - 환경 변수
- `**/*.key`, `**/*.pem` - 키 파일
- `**/secrets/**` - 시크릿 폴더

## 주의사항

- `.env` 파일은 gitignore에 포함됨
- `data/` 폴더의 민감한 정보 (auth.json, config.json)는 커밋하지 않음
- 프로덕션 배포 시 AGENT_TOKEN 반드시 변경

## Gotchas

- **Windows**: `tree` 명령은 플랫폼별로 다르게 동작 (Windows: `tree /F /A`, Unix: `tree -L 2`)
- **pnpm 필수**: npm/yarn 대신 pnpm 사용 (모노레포 워크스페이스 기능)
- **포트 충돌**: 릴레이(4000), 웹(5173) 포트가 사용 중이면 실행 실패
- **첫 실행**: 마스터 계정은 localhost에서만 생성 가능 (보안)
- **CSS 토큰**: 스타일은 `global.css`의 3단계 토큰 계층 사용 (Primitive → Semantic → Component)
- **테마**: 라이트 모드가 기본, 다크 모드는 `[data-theme="dark"]` 또는 시스템 설정 자동 감지
