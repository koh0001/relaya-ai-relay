# Relaya AI Relay

## 프로젝트 개요
Relaya는 AI 에이전트와 사용자 간의 실시간 커뮤니케이션을 위한 릴레이 서버입니다. WebSocket 기반의 에이전트 연결, JWT 인증, 채팅 세션 관리 기능을 제공합니다.

## 기술 스택
- **Backend**: Fastify 4.x, TypeScript 5.3
- **Frontend**: React 18, Vite, TypeScript
- **Database**: File-based JSON storage (./data/)
- **Communication**: WebSocket, REST API
- **Package Manager**: pnpm (monorepo)

## 프로젝트 구조
```
relaya-ai-relay/
├── apps/
│   ├── relay/          # 백엔드 API 서버 (Fastify)
│   ├── web/            # 프론트엔드 (React + Vite)
│   └── agent/          # CLI 에이전트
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

# 빌드
pnpm build        # 전체 빌드
pnpm --filter web build    # 웹만 빌드

# 린트
pnpm lint
```

## 환경 변수 (.env)
```env
PORT=4000                    # 릴레이 서버 포트
HOST=0.0.0.0                 # 바인딩 호스트
CORS_ORIGINS=http://localhost:5173,http://your-domain.com:5173
AGENT_TOKEN=your-token       # 에이전트 인증 토큰
DATA_DIR=./data              # 데이터 저장 디렉토리
```

## 용어 정의
- **마스터 관리자 (Admin)**: 서버 전체를 관리하는 관리자
- **팀 관리자**: 특정 팀/조직을 관리하는 관리자
- **에이전트**: 작업을 실행하는 CLI 클라이언트
- **릴레이**: 사용자와 에이전트 간의 통신을 중계하는 서버

## API 엔드포인트
- `GET /health` - 서버 상태 확인
- `POST /auth/login` - 로그인
- `POST /invite/validate` - 초대 코드 검증
- `WS /ws/agent` - 에이전트 WebSocket 연결

## 주의사항
- `.env` 파일은 gitignore에 포함됨
- `data/` 폴더의 민감한 정보 (auth.json, config.json)는 커밋하지 않음
- 프로덕션 배포 시 AGENT_TOKEN 반드시 변경
