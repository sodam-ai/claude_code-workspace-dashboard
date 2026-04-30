# 03 — Phase 분리 계획

## 전체 구조

| Phase | 이름 | 핵심 산출물 | 예상 소요 |
|-------|------|-------------|-----------|
| P1 | 기반 셋업 | CSS 폴리시 적용·npm 실행 확인 | 30분 |
| P2 | 매핑 확장 | 에이전트 71개·스킬 102개 | 30분 |
| P3 | 브리핑 API | vite.config.js 6개 엔드포인트 추가 | 1시간 |
| P4 | 브리핑 탭 UI | BriefingPanel 컴포넌트 | 1시간 |
| P5 | 하네스 탭 UI | HarnessPanel 컴포넌트 | 30분 |
| P6 | 통합 검증 | 14탭 전수 확인·회귀 없음 | 30분 |

---

## P1 — 기반 셋업

### 완료 기준
- [ ] `npm install` 성공 (package.json 기준)
- [ ] `npm run dev` → http://localhost:5173 정상 접근
- [ ] `index.html`에 Pretendard 폰트 링크 추가
- [ ] CSS 변수(`--accent`, `--warn`, `--ok`, `--bg`, `--card`, `--border`) 정의
- [ ] 카드 hover 효과 (220ms ease, violet 그림자)
- [ ] 버튼 마이크로 인터랙션 (brightness·scale)
- [ ] pulse-ok / pulse-warn 키프레임 애니메이션
- [ ] focus-visible amber outline (접근성)

### 작업 항목
1. Template 1 루트 복사 — **이미 완료**
2. `index.html` `<head>`에 Pretendard CDN 링크 2개 추가
3. `index.html` `<style>` 블록에 Template 2 CSS 폴리시 전체 이식
4. `npm install` 실행 확인

---

## P2 — 매핑 확장

### 완료 기준
- [ ] `App.jsx` `AGENT_NAME_KO` = 71개 항목 (기존 22개 포함)
- [ ] `App.jsx` `SKILL_NAME_KO` = 102개 항목 (기존 17개 포함)
- [ ] 기존 항목 누락 없음 (회귀 없음)

### 작업 항목
1. `App.jsx` `AGENT_NAME_KO` 상수를 Template 2 `Fl` dict 전체로 교체
   - 기존 22개 + 신규 49개 = 71개
2. `App.jsx` `SKILL_NAME_KO` 상수를 Template 2 `bn` dict 전체로 교체
   - 기존 17개 + 신규 85개 = 102개

---

## P3 — 브리핑 API

### 완료 기준
- [ ] `vite.config.js`에 6개 핸들러 함수 추가
- [ ] 미들웨어 라우트에 6개 경로 등록
- [ ] `npm run dev` 상태에서 각 엔드포인트 200 응답 확인
- [ ] `~/.claude/history.jsonl` 없어도 에러 없이 빈 데이터 반환
- [ ] 핸들러 추가 후 dev server 재시작 필수 (`vite.config.js` 수정 시 HMR 미적용)

### 추가 핸들러

| 함수명 | 경로 | 핵심 로직 |
|--------|------|-----------|
| `handleGetBriefingOverview` | `/api/briefing/overview` | history.jsonl 오늘 날짜 라인 수 + sessions/ 수 + tasks/ 수 |
| `handleGetBriefingDevices` | `/api/briefing/devices` | history.jsonl 최근 3000라인 cwd 기준 그룹핑 |
| `handleGetBriefingActivity` | `/api/briefing/activity` | 오늘 명령수·프로젝트수 |
| `handleGetBriefingSchedule` | `/api/briefing/schedule` | scheduled-tasks/ frontmatter + tasks/ subtask JSON |
| `handleGetBriefingProjectsSummary` | `/api/briefing/projects-summary` | projects/ jsonl 첫·마지막 메시지 요약 |
| `handleGetBriefingPendingApprovals` | `/api/briefing/pending-approvals` | 활성 세션 jsonl 마지막 tool_use 추출 |

---

## P4 — 브리핑 탭 UI

### 완료 기준
- [ ] `TABS` 배열 앞에 `{ id: "briefing", icon: "🎯", label: "브리핑" }` 추가
- [ ] `BriefingPanel` 컴포넌트 구현 (App.jsx 내)
- [ ] useFetch 훅 6개 추가 (`briefing` 접두사)
- [ ] 30초 자동 갱신 (`useEffect + setInterval`)
- [ ] 빈 데이터 graceful 처리 (데이터 없으면 "데이터 없음" 표시)
- [ ] 기존 12탭 동작 이상 없음

### BriefingPanel 섹션 구성
1. **개요 카드 행** (4개): 오늘 명령수 / 활성 세션 / 태스크 / 프로젝트
2. **디바이스 섹션**: 디바이스별 최근 프로젝트 목록 (최대 8개)
3. **예약 작업**: scheduled 카드 목록
4. **태스크 진행률**: 진행바 + 완료/전체 표시
5. **승인 대기**: 도구명 + ageSeconds + sessionId 카드

---

## P5 — 하네스 탭 UI

### 완료 기준
- [ ] `TABS` 배열에 `{ id: "harness", icon: "🏗️", label: "하네스" }` 추가
- [ ] `HarnessPanel` 컴포넌트 구현 (App.jsx 내)
- [ ] 0-100 점수 숫자 표시
- [ ] 7항목 통과(✓)/실패(✗) 아이콘 표시
- [ ] 추가 API 불필요 (기존 useFetch 데이터 재사용)

### 점수 계산 로직
기존 `claudeMd`, `settings`, `hooks`, `agents`, `skills`, `connectors`, `plugins` useFetch 결과를 받아 클라이언트에서 7개 조건 평가 → 합산 (최대 100점)

---

## P6 — 통합 검증

### 완료 기준
- [ ] `npm run dev` 에러 없이 실행
- [ ] 14탭 모두 클릭 → 로딩 또는 콘텐츠 표시 (빈 화면도 OK, 에러 아님)
- [ ] 브리핑 탭: 30초 후 `lastUpdate` 변경 확인
- [ ] 하네스 탭: 점수 표시 (0~100 범위 내)
- [ ] 에이전트 탭: 71개 매핑 이름 표시
- [ ] 스킬 탭: 102개 매핑 이름 표시
- [ ] 기존 편집 기능 (지침·설정·스킬·에이전트 PUT/DELETE) 정상 동작
- [ ] 브라우저 콘솔 에러 없음

---

## 구현 원칙

1. **회귀 방지 우선** — 기존 12탭 기능을 깨지 않는 순서로 추가
2. **API 먼저, UI 나중** — P3 완료 확인 후 P4 시작
3. **Graceful 처리** — 파일 없음(ENOENT)·빈 배열 모두 정상 처리
4. **최소 침습** — App.jsx 기존 컴포넌트 로직 변경 금지, 추가만
5. **인라인 스타일 일관성** — 기존 `S` 스타일 객체 패턴 따름
