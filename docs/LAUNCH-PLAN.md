# Relaya 공개 전환 계획

## 현재 상태

| 항목 | 상태 | 비고 |
|------|------|------|
| 코어 기능 | ✅ 완료 | 채팅, 에이전트, 관리자 대시보드 |
| 보안 | ✅ 완료 | 인증, 권한, 샌드박스 |
| 테스트 | ✅ 47개 통과 | 단위 테스트 |
| 빌드 | ✅ 성공 | 프로덕션 빌드 |
| 라이센스 | ✅ CC BY-NC 4.0 | 비상업적 사용 허용 |
| 문서 | ✅ 다국어 지원 | EN, KO, JA, ZH |

---

## Phase 1: 공개 준비 (완료)

- [x] 라이센스 설정 (CC BY-NC 4.0)
- [x] 민감 정보 제거 (개인 도메인, API 키)
- [x] .gitignore 정리
- [x] .env.example 템플릿 생성
- [x] README 업데이트
- [x] 불필요 문서 삭제

---

## Phase 2: GitHub 공개 설정

### 2.1 Repository 설정
```bash
# GitHub CLI로 토픽 추가
gh repo edit koh001/relaya-ai-relay \
  --description "Claude Code remote control system - Web chat to AI-powered dev tasks" \
  --add-topic ai \
  --add-topic claude \
  --add-topic remote-development \
  --add-topic typescript \
  --add-topic react \
  --add-topic websocket \
  --add-topic automation
```

### 2.2 공개 전환
1. GitHub Settings → General → Danger Zone
2. "Change repository visibility" → Public
3. 확인 및 완료

### 2.3 필수 설정
- [ ] Branch protection rules (main/master)
- [ ] Issue templates 생성
- [ ] Pull request template 생성
- [ ] GitHub Actions CI/CD 설정

---

## Phase 3: 홍보 전략

### 3.1 초기 홍보 채널

| 채널 | 대상 | 내용 |
|------|------|------|
| **Reddit** | r/programming, r/webdev | 프로젝트 소개 |
| **Hacker News** | Show HN | 데모 + 기술 설명 |
| **Twitter/X** | 개발자 커뮤니티 | 스크린샷 + 기능 하이라이트 |
| **Dev.to** | 기술 블로그 | 튜토리얼 작성 |
| **한국 커뮤니티** | 디스콰이엇, 커리어리 | 한글 소개글 |

### 3.2 핵심 메시지

> **"채팅으로 원격 개발 작업을 제어하세요"**
>
> Relaya는 웹 채팅 인터페이스로 Claude Code를 원격 제어하는 시스템입니다.
> 슬래시 명령어로 빌드, 테스트, 린트를 빠르게 실행하고,
> 자연어로 AI에게 개발 작업을 요청할 수 있습니다.

### 3.3 데모 자료 준비
- [ ] GIF/영상 데모 (채팅 → 에이전트 실행)
- [ ] 스크린샷 (라이트/다크 테마)
- [ ] 아키텍처 다이어그램

---

## Phase 4: 커뮤니티 구축

### 4.1 기여자 유치
- CONTRIBUTING.md 개선
- Good first issues 라벨링
- 문서 번역 기여 요청

### 4.2 피드백 수집
- GitHub Discussions 활성화
- 이슈 템플릿 (Bug, Feature, Question)
- 로드맵 공개 (docs/ROADMAP.md)

---

## Phase 5: 수익화 옵션 (미래)

### 5.1 상업적 라이센스
- 기업용 유료 라이센스
- SLA 지원 패키지

### 5.2 호스팅 서비스
- Managed Relaya 서비스
- 클라우드 에이전트 제공

### 5.3 프리미엄 기능
- 고급 분석/모니터링
- 팀 협업 기능 강화
- 엔터프라이즈 SSO

---

## 체크리스트

### 공개 전 필수
- [x] 민감 정보 제거
- [x] 라이센스 설정
- [x] README 완성
- [ ] 데모 자료 준비
- [ ] GitHub 설정 완료

### 공개 후 1주일
- [ ] 소셜 미디어 공유
- [ ] Hacker News 포스팅
- [ ] 첫 이슈 대응

### 공개 후 1개월
- [ ] 피드백 기반 개선
- [ ] 기여자 확보
- [ ] v1.1 로드맵 수립
