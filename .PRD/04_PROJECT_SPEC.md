# 04 — 프로젝트 스펙

## 1. 기술 스택

| 항목 | 기술 | 버전 |
|------|------|------|
| UI 프레임워크 | React | 19.0.0 |
| 빌드 도구 | Vite | 6.0.0 |
| 언어 | JavaScript (ES Modules) | ES2020+ |
| 스타일링 | Inline CSS 객체 (`S` 상수) | — |
| 런타임 | Node.js | 18+ |
| 패키지 관리 | npm | — |
| 폰트 | Pretendard (CDN) | v1.3.9 |

---

## 2. 프로젝트 구조

```
26y_04m_30d_claude-workspace-dashboard/
├── .PRD/                        # PRD 문서 (개발 전용, 배포 제외)
│   ├── README.md
│   ├── 01_PRD.md
│   ├── 02_DATA_MODEL.md
│   ├── 03_PHASES.md
│   └── 04_PROJECT_SPEC.md
├── .original/                   # 참조 템플릿 (읽기 전용, 수정 금지)
│   ├── claude-workspace-dashboard-template_1/
│   └── claude-workspace-dashboard-template_2/
├── src/
│   ├── App.jsx                  # 메인 컴포넌트 (모든 패널·로직 포함)
│   └── main.jsx                 # React DOM 마운트
├── index.html                   # HTML 진입점 + CSS 폴리시
├── vite.config.js               # Vite 설정 + API 미들웨어 서버
├── package.json
└── CLAUDE.md                    # 프로젝트 AI 지침
```

---

## 3. 핵심 파일 명세

### `src/App.jsx`

**역할**: 전체 UI 로직을 하나의 파일에 포함 (모놀리식 컴포넌트 패턴)

**주요 상수**:
- `TABS` — 탭 목록 (최종 14개)
- `AGENT_NAME_KO` — 에이전트 한글 매핑 (71개)
- `SKILL_NAME_KO` — 스킬 한글 매핑 (102개)
- `SKILL_DESC_KO` — 스킬 설명
- `CONNECTOR_META` — 플랫폼 아이콘·색상
- `CONNECTOR_TOOL_KO` — 도구 한글 매핑
- `S` — 전역 스타일 객체 (인라인 CSS)

**커스텀 훅**:
- `useFetch(url)` — API 데이터 페칭 + 상태 관리
  반환: `{ data: null | T, loading: boolean, error: string | null }`
  초기값: `{ data: null, loading: true, error: null }`
- `useToast()` — 토스트 알림

**패널 컴포넌트** (기존 12 + 신규 2):
```
OverviewPanel, DirectivesPanel, SkillsPanel, ConnectorsPanel,
HooksPanel, AgentsPanel, PluginsPanel, SettingsPanel, GuidePanel,
MonitorPanel, CapabilitiesPanel, ChatPanel,
BriefingPanel (신규), HarnessPanel (신규)
```

### `vite.config.js`

**역할**: Vite 빌드 설정 + 인메모리 API 서버 (Node.js 플러그인)

**API 핸들러 패턴**:
```javascript
async function handleGetXxx(_req, res) { ... }  // GET 핸들러
function json(res, data, status)                 // JSON 응답 헬퍼
function jsonError(res, message, status)         // 에러 응답 헬퍼
function collectBody(req)                        // POST/PUT body 수집
```

**미들웨어 라우트 패턴**:
```javascript
if (req.url === '/api/xxx') {
  if (req.method === 'GET') return await handleGetXxx(req, res);
  return jsonError(res, 'Method not allowed', 405);
}
```

### `index.html`

**역할**: SPA 진입점 + CSS 폴리시 (attribute selector 기반)

**CSS 폴리시 전략**: React 인라인 스타일을 `attribute selector + !important`로 외부에서 덮어씀. App.jsx 수정 없이 시각 개선 가능.

---

## 4. 코딩 컨벤션

| 항목 | 규칙 |
|------|------|
| 컴포넌트 | 함수형 (`function Xxx() {}`) |
| 상태 | React Hooks (`useState`, `useEffect`, `useCallback`, `useRef`) |
| 스타일 | `S` 객체 인라인 스타일. CSS 클래스 사용 금지 |
| API 호출 | `useFetch(url)` 재사용. 직접 `fetch()` 호출 금지 |
| 에러 처리 | `toast()` 알림 + 콘솔 로그 |
| 변수명 | camelCase (JS), UPPER_SNAKE_CASE (상수) |
| 파일 수 | App.jsx 단일 파일 원칙 유지 |

---

## 5. AI 행동 규칙

### 수정 금지 영역
- `.original/` — 참조 전용, 절대 수정 금지
- `.PRD/` — 문서만, 구현 코드 추가 금지
- `src/main.jsx` — 4줄 마운트 코드, 변경 불필요

### 안전 원칙
- `vite.config.js` 편집 전 기존 라우트 목록 Read 선행
- `App.jsx` 편집 시 offset 지정해 필요 섹션만 Read (5500줄+ 파일)
- `~/.claude/` 파일 쓰기 시 임시파일 → rename 패턴 유지
- `ENOENT` 에러는 빈 배열/객체로 graceful 처리
- **settings.json PUT 검증**: `JSON.parse()` 성공 확인 후 파일 기록. 파싱 실패 시 400 반환, 파일 미수정
- **EBUSY/EPERM 처리**: 파일 잠금으로 읽기 실패 시 빈 배열/객체 반환 (토스트 없음, 무음 처리)

### 보안 원칙 (필수 — 미준수 시 구현 거부)
- **Windows 경로**: 하드코딩 `~` 절대 사용 금지. 반드시 `os.homedir()` 사용
  ```javascript
  // 금지: '~/.claude/settings.json'
  // 필수: path.join(os.homedir(), '.claude', 'settings.json')
  ```
- **localhost 바인딩**: `vite.config.js` server 옵션에 `host: '127.0.0.1'` 명시 (0.0.0.0 금지)
- **CSRF 방어**: PUT/DELETE 핸들러 진입 시 Origin 헤더 검증
  - Origin 헤더 없거나 `http://localhost:` 로 시작하지 않으면 403 반환 (curl·Postman 포함)
  ```javascript
  const origin = req.headers['origin'] || '';
  if (!origin.startsWith('http://localhost:')) return jsonError(res, 'Forbidden', 403);
  ```
- **경로 순회 방어**: 파일 경로 인자는 `path.resolve()` 후 아래 허용 경로 중 하나인지 확인 필수
  - 허용 ①: `path.join(os.homedir(), '.claude')` 디렉토리 및 그 하위 (`/.claude/` 내부)
  - 허용 ②: `path.join(os.homedir(), '.claude.json')` 커넥터 파일 (디렉토리 외부 단일 파일)
  ```javascript
  const safe = path.resolve(userPath);
  const claudeDir = path.join(os.homedir(), '.claude');
  const claudeJson = path.join(os.homedir(), '.claude.json');
  const ok = safe === claudeDir || safe.startsWith(claudeDir + path.sep) || safe === claudeJson;
  if (!ok) return jsonError(res, 'Invalid path', 400);
  ```
- **요청 크기 제한**: `collectBody()` 에서 누적 크기 초과 시 즉시 거부
  - CLAUDE.md 관련: 512KB
  - 나머지 모든 PUT: 64KB

### Error Boundary 원칙
- `BriefingPanel`·`HarnessPanel`은 반드시 독립 Error Boundary로 감쌈
- 외부 파일 파싱 실패가 전체 앱 크래시(흰 화면)로 전파 금지
- 에러 발생 패널은 "데이터 로드 실패" 메시지 표시, 나머지 탭 정상 작동 유지

### 탭 추가 패턴
```javascript
// 1. TABS 배열에 항목 추가
{ id: "new-tab", icon: "🔥", label: "새 탭" }

// 2. useFetch 추가 (필요 시)
const newData = useFetch("/api/new-endpoint");

// 3. 렌더링 섹션에 조건부 패널 추가
{tab === "new-tab" && <NewPanel data={newData.data} />}

// 4. NewPanel 컴포넌트 정의
function NewPanel({ data }) { ... }
```

---

## 6. 환경 요건

| 항목 | 최소 | 권장 |
|------|------|------|
| Node.js | 18.0 | 20 LTS |
| npm | 9.0 | 최신 |
| OS | Windows 10 / macOS 12 / Ubuntu 20.04 | — |
| 브라우저 | Chrome 110+ / Edge 110+ | Chrome 최신 |
| `~/.claude/` | 디렉토리 존재 | CLAUDE.md 있음 |

---

## 7. 실행 명령

> **이 도구는 로컬 개발 전용. 배포·빌드 시나리오 없음.**

```bash
# 의존성 설치
npm install

# 개발 서버 시작 (유일한 실행 방법)
npm run dev
# → http://localhost:5173
```

> ⚠️ `npm run build` / `npm run preview` 사용 금지.
> preview 모드는 `vite.config.js` API 플러그인이 미실행되어 모든 `/api/*`가 404 오류 발생.
