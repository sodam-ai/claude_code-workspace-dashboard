# 02 — 데이터 모델

## 1. 데이터 소스

모든 데이터는 `~/.claude/` 파일시스템에서 읽는다. 외부 서비스 의존 없음.

| 경로 | 용도 |
|------|------|
| `~/.claude/CLAUDE.md` | 글로벌 지침 |
| `~/.claude/settings.json` | 권한·훅·설정 |
| `~/.claude/skills/` | 스킬 디렉토리 |
| `~/.claude/agents/*.md` | 에이전트 YAML frontmatter |
| `~/.claude/plugins/installed_plugins.json` | 플러그인 목록 |
| `~/.claude/sessions/*.json` | 활성 세션 |
| `~/.claude/tasks/*/` | 태스크·서브태스크 JSON |
| `~/.claude/scheduled-tasks/*/SKILL.md` | 예약 작업 |
| `~/.claude/history.jsonl` | 명령 히스토리 |
| `~/.claude/projects/` | 프로젝트별 디렉토리 |
| `~/.claude.json` | MCP 커넥터 설정 |

### `history.jsonl` 라인 스키마

각 라인은 독립 JSON 객체 (JSONL 형식):
```json
{"timestamp": 1714500000000, "cwd": "/Users/user/my-project", "command": "claude ..."}
```
- `timestamp`: Unix milliseconds — 날짜 필터링 기준 (오늘 여부 판단)
- `cwd`: 절대 경로 — 디바이스 분류 및 프로젝트 식별 기준
- 라인 파싱 실패(JSON 오류) 시 해당 라인 건너뜀 (graceful)

---

## 2. 기존 API 엔드포인트 (Template 1 원본 유지)

| 메서드 | 경로 | 응답 핵심 필드 |
|--------|------|----------------|
| GET | `/api/claude-md` | `{ raw: string, sections: [{title, content[]}] }` |
| PUT | `/api/claude-md` | body: `{ raw }` or `{ sections }` |
| GET | `/api/settings` | settings.json 전체 객체 |
| PUT | `/api/settings` | settings.json 전체 객체 |
| GET | `/api/skills` | `{ skills: [{name, description, path, global}] }` |
| DELETE | `/api/skills` | `{ ok: true }` |
| GET | `/api/plugins` | `{ plugins: [{name, enabled}] }` |
| GET | `/api/connectors` | `{ connectors: [{name, tools[]}] }` |
| GET | `/api/projects` | `{ projects: [{name, path, hasClaude}] }` |
| GET | `/api/hooks` | `{ hooks: [{event, matcher, command}] }` |
| GET | `/api/agents` | `{ agents: [{name, description, tools[]}] }` |
| PUT | `/api/agents` | 에이전트 파일 내용 |
| DELETE | `/api/agents` | `{ ok: true }` |
| GET | `/api/guide/recommended-settings` | `{ profiles: [{name, description, settings}] }` |

**DELETE 요청 바디 포맷**: DELETE 메서드는 body에 JSON 전송 (`collectBody` 재사용)
- `DELETE /api/skills` → body: `{ "name": "skill-name" }`
- `DELETE /api/agents` → body: `{ "name": "agent-name" }`

> **directives 탭 plan·handoff·brand-voice**: `/api/claude-md` 의 `sections[]` 배열에서
> `## PLAN`, `## HANDOFF`, `## BRAND-VOICE` 섹션명으로 분기 처리 (별도 파일 아님).
> CLAUDE.md에 해당 섹션 없으면 빈 편집기 표시.

---

## 3. 신규 API 엔드포인트 (vite.config.js 추가)

### GET `/api/briefing/overview`

```json
{
  "projectCount": 12,
  "taskCount": 3,
  "sessionCount": 2,
  "commandCount": 47,
  "todayProjectCount": 5,
  "lastUpdate": 1714500000000
}
```

- `commandCount`: history.jsonl에서 오늘 날짜 타임스탬프 라인 수 (최근 50,000라인 이내에서만 집계)
- `lastUpdate`: Unix ms

### GET `/api/briefing/devices`

```json
{
  "devices": [
    {
      "id": "device-a",
      "label": "PC",
      "projectCount": 8,
      "recentProjects": [
        {
          "displayName": "my-project",
          "path": "/home/user/my-project",
          "lastActivity": 1714499900000
        }
      ]
    }
  ]
}
```

- history.jsonl 최근 3000라인 기준, cwd로 디바이스 분류
- `recentProjects` 최대 8개, lastActivity 내림차순

### GET `/api/briefing/activity`

```json
{
  "today": { "commandCount": 47, "projectCount": 5 },
  "activities": []
}
```

- `activities: []` — 예약됨. v2.1 이후 일별 활동 히스토리 확장 예정. 현재 항상 빈 배열 반환

### GET `/api/briefing/schedule`

```json
{
  "scheduled": [
    {
      "id": "my-task",
      "title": "야간 정리",
      "description": "매일 자정 실행",
      "updatedAt": 1714499900000
    }
  ],
  "tasks": [
    {
      "id": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
      "kind": "agent",
      "teamName": "",
      "totalCount": 5,
      "completedCount": 3,
      "lockActive": false,
      "device": "PC",
      "updatedAt": 1714499900000,
      "subtasks": [
        {
          "id": "sub-1",
          "subject": "서브태스크명",
          "description": "설명 (200자 이하)",
          "status": "completed"
        }
      ]
    }
  ]
}
```

### GET `/api/briefing/projects-summary`

```json
{
  "summaries": [
    {
      "name": "project-name",
      "path": "/home/user/project",
      "firstRequest": "첫 요청 내용 (100자)",
      "lastResult": "마지막 결과 (100자)"
    }
  ],
  "projects": []
}
```

- 각 프로젝트 jsonl은 첫 20라인 + 마지막 20라인만 읽기 (대형 프로젝트 OOM 방지)
- `summaries` 최대 20개 (lastActivity 내림차순)

### GET `/api/briefing/pending-approvals`

```json
{
  "approvals": [],
  "pending": [
    {
      "project": "project-name",
      "tool": "Bash",
      "device": "PC",
      "ageSeconds": 42,
      "sessionId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
    }
  ]
}
```

- 활성 세션 jsonl 마지막 `tool_use` 추출 (휴리스틱)
- `ageSeconds` 오름차순 정렬

---

## 4. 하네스 점수 계산 모델

7개 API 응답을 조합해 클라이언트에서 계산.

| 항목 | 데이터 소스 | 통과 조건 | 점수 |
|------|-------------|-----------|------|
| CLAUDE.md | `/api/claude-md` | `sections.length > 0` | 20점 |
| 권한 | `/api/settings` | `permissions.allow.length > 0` | 15점 |
| 훅 | `/api/hooks` | `hooks.length > 0` | 15점 |
| 에이전트 | `/api/agents` | `agents.length > 0` | 15점 |
| 스킬 | `/api/skills` | `skills.length > 0` | 15점 |
| 커넥터 | `/api/connectors` | `connectors.length > 0` | 10점 |
| 플러그인 | `/api/plugins` | `plugins.length > 0` | 10점 |

---

## 5. 매핑 데이터 (클라이언트 상수)

### AGENT_NAME_KO (71개)

Template 2 minified JS의 `Fl` dict 전체. 주요 추가:
- `code-architect`, `code-explorer`, `code-simplifier`, `comment-analyzer`
- `gsd-*` 19개 (advisor-researcher, debugger, executor 등)
- 언어별: `cpp-reviewer`, `csharp-reviewer`, `dart-build-resolver`, `flutter-reviewer`
- `java-reviewer`, `kotlin-reviewer`, `rust-reviewer`, `typescript-reviewer`
- `seo-specialist`, `silent-failure-hunter`, `type-design-analyzer`

### SKILL_NAME_KO (102개)

Template 2 minified JS의 `bn` dict 전체. 주요 추가:
- `gsd-*` 약 70개
- `django-patterns`, `django-tdd`, `django-verification`
- `dart-flutter-patterns`, `android-clean-architecture`
- `cpp-coding-standards`, `cpp-testing`, `csharp-testing`, `dotnet-patterns`
- `frontend-design`, `api-design`, `ui-ux-pro-max`
- `audit`, `harden`, `optimize`, `polish`, `onboard`
