# 01 — 제품 요구사항 (PRD)

## 1. 제품 개요

**제품명**: Claude 워크스페이스 대시보드 v2  
**목적**: `~/.claude/` 디렉토리의 모든 자산(지침·스킬·에이전트·훅·커넥터·플러그인·세션·태스크)을 한 화면에서 확인·편집할 수 있는 로컬 웹 대시보드  
**사용자**: Claude Code를 사용하는 개발자 (비개발자 포함)  
**실행**: `npm run dev` → http://localhost:5173

---

## 2. 배경 및 동기

두 참조 템플릿의 장점을 통합한다:
- **Template 1**: React 19 + Vite 6, 소스 코드 포함, 12탭, 편집 기능
- **Template 2**: 14탭, 브리핑·하네스·71에이전트·102스킬·CSS폴리시 등 독점 기능

목표: **편집 가능 + 기능 풍부**한 단일 npm 기반 대시보드

---

## 3. 기능 요구사항

### 3.1 기존 탭 유지 (Template 1)

| 탭 ID | 아이콘 | 이름 | 핵심 기능 |
|-------|--------|------|-----------|
| overview | ◇ | 개요 | 전체 통계 카드 |
| directives | ◈ | 지침 | CLAUDE.md·plan·handoff·brand-voice 편집 |
| skills | ⚡ | 스킬 | 스킬 생성·복사·삭제 + 이름 검색 필터 |
| connectors | 🔗 | 커넥터 | MCP 플랫폼·도구 시각화 |
| hooks | 🪝 | 훅 | 훅 편집·토글 |
| agents | 🤖 | 에이전트 | 에이전트 편집·삭제 + 이름 검색 필터 |
| plugins | 🔌 | 플러그인 | 플러그인 목록 |
| settings | ⚙️ | 설정 | settings.json 편집 |
| guide | 📖 | 가이드 | 14종 템플릿·로드맵 |
| monitor | 🎮 | 모니터 | 활성 세션 조회 (세션 종료 등 관리 기능 제외) |
| capabilities | 🗺️ | 능력 맵 | 기존 API 집계 결과 조합해 클라이언트에서 시각화 |
| chat | 💬 | 도우미 | 로컬 FAQ 챗봇 |

### 3.2 신규 기능 (Template 2 흡수)

#### FR-01: 브리핑 탭 (🎯)
- 오늘 명령 수 + 활성 프로젝트 수 (`history.jsonl` 기반)
- 활성 세션 수 + 태스크 수
- 디바이스별 최근 프로젝트 (cwd 기반 분류, 최대 8개)
- 예약 작업 목록 (`~/.claude/scheduled-tasks/*/SKILL.md`)
- 태스크 진행률 — 완료/전체 (`~/.claude/tasks/*/`)
- 승인 대기 카드 (활성 세션 jsonl 마지막 tool_use 휴리스틱)
- 30초 자동 갱신

#### FR-02: 하네스 탭 (🏗️)
- 건강 점수 0-100: CLAUDE.md·권한·훅·에이전트·스킬·커넥터·플러그인 7항목
- 항목별 통과/실패 표시

#### FR-03: 에이전트 매핑 확장
- 22개 → 71개 (everything-claude-code, gsd-*, 언어별 리뷰어, seo, silent-failure-hunter 등)

#### FR-04: 스킬 매핑 확장
- 17개 → 102개 (gsd-*, django, android, cpp, dotnet, ui-ux-pro-max 등)

#### FR-05: CSS 폴리시
- Pretendard 폰트 (CDN, index.html 헤드)
- CSS 변수: `--accent #a78bfa`, `--warn #fbbf24`, `--ok #4ade80`
- 카드 hover: 테두리 + violet 그림자 (220ms ease)
- 버튼 마이크로 인터랙션: brightness·scale
- 작업중 dot pulse (green), 승인대기 dot pulse (amber)
- 접근성: focus-visible amber outline

---

## 4. 비기능 요구사항

| 코드 | 요건 |
|------|------|
| NFR-01 | `npm run dev` 한 명령으로 실행 |
| NFR-02 | 데이터 소스: `~/.claude/` 파일시스템 전용 |
| NFR-03 | 브리핑 탭만 30초 자동 갱신, 나머지 수동 |
| NFR-04 | 편집 시 원자적 쓰기 (임시파일 → rename) |
| NFR-05 | 외부 CDN: Pretendard 폰트만 (offline fallback 포함) |
| NFR-06 | 에러 발생 시 토스트 알림으로 사용자 통보 |

---

## 5. 범위 외 (Out of Scope)

- 모바일 최적화
- 다국어 지원
- 클라우드 동기화
- 사용자 인증
- Python 백엔드 의존성
- 배포·프로덕션 빌드 (`npm run dev` 전용)
- 세션 강제 종료 등 관리 기능

---

## 6. 성공 지표

| 지표 | 기준값 |
|------|--------|
| `npm run dev` 기동 시간 | 3초 이하 |
| 탭 전환 응답 | 100ms 이하 (캐시된 데이터 기준) |
| 브리핑 API 6개 응답 | 500ms 이하 (history.jsonl 50K 라인 기준) |
| PUT 후 화면 갱신 | 2초 이하 |
| 브라우저 콘솔 에러 | 0개 (P6 완료 기준) |
| 하네스 점수 범위 | 0~100 사이 정수 (P6 완료 기준) |
