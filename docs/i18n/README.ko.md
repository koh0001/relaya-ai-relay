[English](./README.en.md) | **한국어** | [日本語](./README.ja.md) | [中文](./README.zh.md)

---

<div align="center">
  <h1>🚀 Relaya</h1>
  <p><strong>AI 기반 원격 개발 어시스턴트</strong></p>
  <p>브라우저에서 명령을 보내고, AI가 조율하고, 에이전트가 안전하게 실행합니다.</p>
</div>

---

## ✨ Relaya란?

Relaya는 브라우저와 로컬 개발 에이전트를 연결하는 보안 작업 릴레이 시스템입니다. AI 기능이 강화된 개발 환경과 여러분 사이의 다리 역할을 합니다.

**주요 기능:**
- 💬 **채팅 인터페이스** - AI 어시스턴트와 자연스러운 대화
- 🤖 **에이전트 시스템** - 로컬 머신에서 안전한 실행
- 🎛️ **관리자 대시보드** - 사용자, 팀, 프로젝트 관리
- 🔐 **역할 기반 접근** - 마스터, 관리자, 멤버 역할
- 🌐 **다국어 지원** - 한국어, 영어, 일본어, 중국어

---

## 🚀 빠른 시작

### 사전 요구사항
- Node.js 18+
- pnpm 8+

### 1. 클론 및 설치

```bash
git clone https://github.com/koh0001/relaya-ai-relay.git
cd relaya-ai-relay
pnpm install
```

### 2. Relay 서버 시작

```bash
pnpm --filter relay dev
```

### 3. Web 앱 시작

```bash
pnpm --filter web dev
```

### 4. 브라우저에서 열기

`http://localhost:5173` 접속

---

## 📱 사용자 가이드

### 처음 설정하기

Relaya를 처음 열면 마스터 로그인 페이지가 표시됩니다:

![마스터 로그인](../images/ko/01-master-login.png)

1. **마스터 계정 생성** (localhost에서만 가능)
   - 원하는 사용자명과 비밀번호 입력
   - 이 계정은 전체 관리자 권한을 가집니다

### 채팅 화면

메인 채팅 화면에서 AI 어시스턴트와 상호작용합니다:

![채팅 화면](../images/ko/02-chat-screen.png)

**기능:**
- 💬 AI 어시스턴트와 채팅
- 🔄 명령 실행할 에이전트 선택
- ⚙️ 설정 접근

### 에이전트 선택기

에이전트 드롭다운을 클릭하여 명령을 실행할 에이전트를 선택하세요:

- **자동** - 팀 내 온라인 에이전트 자동 선택
- **특정 에이전트** - 원하는 에이전트 직접 선택

### 관리자 대시보드

종합적인 관리 도구에 접근하세요:

![관리자 대시보드](../images/ko/03-admin-dashboard.png)

**섹션:**
- **개요** - 시스템 상태 한눈에 보기
- **에이전트** - 연결된 에이전트 모니터링 및 관리
- **프로젝트** - 프로젝트 생성 및 설정
- **사용자** - 사용자 계정 관리
- **초대 링크** - 초대 링크 생성
- **AI 설정** - Claude API 설정

### 에이전트 관리

![에이전트 관리](../images/ko/04-agent-management.png)

- 온라인/오프라인 에이전트 확인
- 에이전트 핑으로 연결 확인
- 에이전트를 팀에 할당

### 프로젝트 관리

![프로젝트 관리](../images/ko/05-project-management.png)

- 새 프로젝트 생성
- Git 저장소 연결
- 허용된 명령어 설정

### 봇 커스터마이징

![설정](../images/ko/06-settings.png)

- 프리셋 봇 성격 선택
- 나만의 스타일로 커스텀 봇 만들기
- 아바타, 이름, 인사말 커스터마이징

---

## 🔧 설정

### 환경 변수

`apps/relay/`에 `.env` 파일 생성:

```env
# 서버 포트
PORT=3000

# Claude API (선택사항)
ANTHROPIC_API_KEY=sk-ant-...
```

### 에이전트 설정

`apps/agent/`에 `agent.config.json` 생성:

```json
{
  "relayUrl": "ws://localhost:3000",
  "agentId": "my-agent",
  "secret": "your-secret-key"
}
```

---

## 📖 추가 문서

- [아키텍처](./ARCHITECTURE.ko.md) - 시스템 설계 상세
- [확장성](./EXTENSIBILITY.ko.md) - Relaya 확장 방법
- [보안](./SECURITY.ko.md) - 보안 고려사항
- [기여하기](./CONTRIBUTING.ko.md) - 기여 방법

---

## 🤝 지원

- **이슈**: [GitHub Issues](https://github.com/koh0001/relaya-ai-relay/issues)
- **토론**: [GitHub Discussions](https://github.com/koh0001/relaya-ai-relay/discussions)

---

<div align="center">
  <p>Made with ❤️ by the Relaya Team</p>
</div>
