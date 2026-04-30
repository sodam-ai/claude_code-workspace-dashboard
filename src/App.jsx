import React, { useState, useEffect, useCallback, useRef } from "react";

/* ───────────────────────────── 상수 ───────────────────────────── */
const API = "";                        // 같은 origin — vite proxy 또는 같은 서버
const TABS = [
  { id: "harness",     icon: "🏗️", label: "하네스" },
  { id: "overview",    icon: "◇",  label: "개요" },
  { id: "directives",  icon: "◈",  label: "지침" },
  { id: "skills",      icon: "⚡", label: "스킬" },
  { id: "connectors",  icon: "🔗", label: "커넥터" },
  { id: "hooks",       icon: "🪝", label: "훅" },
  { id: "agents",      icon: "🤖", label: "에이전트" },
  { id: "plugins",     icon: "🔌", label: "플러그인" },
  { id: "settings",    icon: "⚙️",  label: "설정" },
  { id: "guide",       icon: "📖", label: "가이드" },
  { id: "monitor",       icon: "🎮", label: "모니터" },
  { id: "capabilities", icon: "🗺️", label: "능력 맵" },
];

const CONNECTOR_META = {
  notion:  { icon: "📓", color: "#000" },
  slack:   { icon: "💬", color: "#4A154B" },
  gmail:   { icon: "✉️",  color: "#EA4335" },
  gcal:    { icon: "📅", color: "#4285F4" },
  canva:   { icon: "🎨", color: "#00C4CC" },
  figma:   { icon: "🖼",  color: "#F24E1E" },
};

const EXTRA_FILES = [
  {
    name: "plan.md",
    icon: "📐",
    label: "작업 계획",
    description: "현재 진행 중인 작업의 목표, 완료 기준, 단계를 정리합니다. Claude가 다음 세션에서 이어받을 수 있습니다.",
    template: `# 작업 계획

## 목표
[이번 작업의 목표]

## 완료 기준
- [ ] [기준 1]
- [ ] [기준 2]

## 단계
1. [단계 1]
2. [단계 2]
3. [단계 3]

## 참고 자료
- [파일명 또는 링크]
`,
  },
  {
    name: "handoff.md",
    icon: "🤝",
    label: "인수인계 메모",
    description: "세션 간 작업 상태를 전달합니다. 끝난 것, 남은 이슈, 다음 단계를 기록합니다.",
    template: `# 인수인계 메모

## 끝난 것
- [완료된 작업]

## 남은 이슈
- [해결되지 않은 문제]

## 통과한 것
- [테스트/린트 결과]

## 아직 안 된 것
- [미완료 항목]

## 다음 단계
- [다음에 해야 할 작업]
`,
  },
  {
    name: "brand-voice.md",
    icon: "🎤",
    label: "브랜드 보이스",
    description: "콘텐츠 작성 시 사용할 톤앤매너, 금지 표현, 예시를 정의합니다.",
    template: `# 브랜드 보이스

## 톤앤매너
- [기본 톤: 전문적/친근한/격식체 등]
- [대상: 누구에게 말하는가]

## 필수 표현
- [항상 사용할 표현이나 키워드]

## 금지 표현
- [절대 사용하지 않을 표현]
- "업계 최고", "혁신적인" 등 과장 표현 금지
- 근거 없는 수치 금지

## 예시
### 좋은 예시
> [브랜드 톤에 맞는 예시 문장]

### 나쁜 예시
> [피해야 할 예시 문장]
`,
  },
];

// ─── 한글 번역 매핑 ───
const SKILL_NAME_KO = {
  "brainstorming": "브레인스토밍",
  "dispatching-parallel-agents": "병렬 에이전트 배치",
  "executing-plans": "계획 실행",
  "finishing-a-development-branch": "개발 브랜치 마무리",
  "receiving-code-review": "코드 리뷰 수신",
  "requesting-code-review": "코드 리뷰 요청",
  "subagent-driven-development": "서브에이전트 기반 개발",
  "systematic-debugging": "체계적 디버깅",
  "test-driven-development": "테스트 주도 개발",
  "using-git-worktrees": "Git 워크트리 활용",
  "using-superpowers": "슈퍼파워 사용법",
  "verification-before-completion": "완료 전 검증",
  "writing-plans": "계획 작성",
  "writing-skills": "스킬 작성",
  "access": "텔레그램 접근 관리",
  "configure": "텔레그램 설정",
  "homepage-ui-expert": "홈페이지 UI/UX 전문가",
  "adapt": "적응",
  "android-clean-architecture": "Android 클린 아키텍처",
  "animate": "애니메이션",
  "api-design": "API 설계",
  "arrange": "정렬",
  "audit": "감사",
  "backend-patterns": "백엔드 패턴",
  "bolder": "강조 처리",
  "clarify": "명확화",
  "coding-standards": "코딩 표준",
  "colorize": "색상 적용",
  "compose-multiplatform-patterns": "Compose 멀티플랫폼 패턴",
  "cpp-coding-standards": "C++ 코딩 표준",
  "cpp-testing": "C++ 테스팅",
  "critique": "비평",
  "csharp-testing": "C# 테스팅",
  "dart-flutter-patterns": "Dart Flutter 패턴",
  "delight": "감동 요소",
  "distill": "정수 추출",
  "django-patterns": "Django 패턴",
  "django-tdd": "Django TDD",
  "django-verification": "Django 검증",
  "dotnet-patterns": ".NET 패턴",
  "extract": "추출",
  "find-skills": "스킬 찾기",
  "frontend-design": "프론트엔드 디자인",
  "gsd-add-backlog": "GSD 백로그 추가",
  "gsd-add-phase": "GSD 단계 추가",
  "gsd-add-tests": "GSD 테스트 추가",
  "gsd-add-todo": "GSD 할일 추가",
  "gsd-analyze-dependencies": "GSD 의존성 분석",
  "gsd-audit-fix": "GSD 감사 수정",
  "gsd-audit-milestone": "GSD 마일스톤 감사",
  "gsd-audit-uat": "GSD UAT 감사",
  "gsd-autonomous": "GSD 자율 모드",
  "gsd-check-todos": "GSD 할일 확인",
  "gsd-cleanup": "GSD 정리",
  "gsd-code-review": "GSD 코드 리뷰",
  "gsd-code-review-fix": "GSD 리뷰 수정",
  "gsd-complete-milestone": "GSD 마일스톤 완료",
  "gsd-debug": "GSD 디버그",
  "gsd-discuss-phase": "GSD 단계 토의",
  "gsd-do": "GSD 실행",
  "gsd-docs-update": "GSD 문서 업데이트",
  "gsd-execute-phase": "GSD 단계 실행",
  "gsd-explore": "GSD 탐색",
  "gsd-fast": "GSD 빠른 실행",
  "gsd-forensics": "GSD 사후 분석",
  "gsd-health": "GSD 상태 점검",
  "gsd-help": "GSD 도움말",
  "gsd-import": "GSD 가져오기",
  "gsd-insert-phase": "GSD 단계 삽입",
  "gsd-intel": "GSD 인텔",
  "gsd-join-discord": "GSD Discord 참여",
  "gsd-list-phase-assumptions": "GSD 가정 목록",
  "gsd-list-workspaces": "GSD 워크스페이스 목록",
  "gsd-manager": "GSD 매니저",
  "gsd-map-codebase": "GSD 코드베이스 매핑",
  "gsd-milestone-summary": "GSD 마일스톤 요약",
  "gsd-new-milestone": "GSD 새 마일스톤",
  "gsd-new-project": "GSD 새 프로젝트",
  "gsd-new-workspace": "GSD 새 워크스페이스",
  "gsd-next": "GSD 다음 단계",
  "gsd-note": "GSD 메모",
  "gsd-pause-work": "GSD 작업 일시정지",
  "gsd-plan-milestone-gaps": "GSD 마일스톤 갭 계획",
  "gsd-plan-phase": "GSD 단계 계획",
  "gsd-plant-seed": "GSD 씨앗 심기",
  "gsd-pr-branch": "GSD PR 브랜치",
  "gsd-profile-user": "GSD 사용자 프로파일",
  "gsd-progress": "GSD 진행률",
  "gsd-quick": "GSD 빠른 작업",
  "gsd-reapply-patches": "GSD 패치 재적용",
  "gsd-remove-phase": "GSD 단계 제거",
  "gsd-remove-workspace": "GSD 워크스페이스 제거",
  "gsd-research-phase": "GSD 단계 리서치",
  "gsd-resume-work": "GSD 작업 재개",
  "gsd-review": "GSD 리뷰",
  "gsd-review-backlog": "GSD 백로그 리뷰",
  "gsd-scan": "GSD 스캔",
  "gsd-secure-phase": "GSD 단계 보안",
  "gsd-session-report": "GSD 세션 보고",
  "gsd-set-profile": "GSD 프로필 설정",
  "gsd-settings": "GSD 설정",
  "gsd-ship": "GSD 배포",
  "gsd-stats": "GSD 통계",
  "gsd-thread": "GSD 스레드",
  "gsd-ui-phase": "GSD UI 단계",
  "gsd-ui-review": "GSD UI 리뷰",
  "gsd-undo": "GSD 되돌리기",
  "gsd-update": "GSD 업데이트",
  "gsd-validate-phase": "GSD 단계 검증",
  "gsd-verify-work": "GSD 작업 검증",
  "gsd-workstreams": "GSD 워크스트림",
  "harden": "보안 강화",
  "normalize": "정규화",
  "onboard": "온보딩",
  "optimize": "최적화",
  "overdrive": "오버드라이브",
  "polish": "다듬기",
  "quieter": "잡음 제거",
  "teach-impeccable": "완벽 교육",
  "typeset": "타입 조판",
  "ui-ux-pro-max": "UI/UX 프로 맥스",
};

const SKILL_DESC_KO = {
  "brainstorming": "모든 창작 작업 전에 반드시 사용. 기능 생성, 컴포넌트 구축, 동작 수정 전 요구사항과 설계를 탐색합니다.",
  "dispatching-parallel-agents": "공유 상태나 순차 의존성 없이 독립적으로 수행 가능한 2개 이상의 작업이 있을 때 사용합니다.",
  "executing-plans": "작성된 구현 계획을 별도 세션에서 리뷰 체크포인트와 함께 실행할 때 사용합니다.",
  "finishing-a-development-branch": "구현이 완료되고 모든 테스트가 통과한 후, 작업을 통합하는 방법을 결정할 때 사용합니다.",
  "receiving-code-review": "코드 리뷰 피드백을 받았을 때, 특히 피드백이 불명확하거나 기술적으로 의문스러운 경우 사용합니다.",
  "requesting-code-review": "작업 완료, 주요 기능 구현 후, 또는 병합 전에 작업이 요구사항을 충족하는지 검증할 때 사용합니다.",
  "subagent-driven-development": "현재 세션에서 독립적인 작업들로 구성된 구현 계획을 실행할 때 사용합니다.",
  "systematic-debugging": "버그, 테스트 실패, 예상치 못한 동작이 발생했을 때, 수정을 제안하기 전에 사용합니다.",
  "test-driven-development": "기능 구현이나 버그 수정 시, 구현 코드를 작성하기 전에 사용합니다.",
  "using-git-worktrees": "현재 작업공간과 격리가 필요한 기능 작업을 시작할 때 사용합니다.",
  "using-superpowers": "대화 시작 시 사용. 스킬을 찾고 사용하는 방법을 설정합니다.",
  "verification-before-completion": "작업 완료, 수정됨, 통과를 주장하기 전에 검증 명령을 실행하고 결과를 확인합니다.",
  "writing-plans": "다단계 작업의 사양이나 요구사항이 있고, 코드를 작성하기 전에 사용합니다.",
  "writing-skills": "새 스킬을 만들거나 기존 스킬을 편집하거나, 배포 전 스킬이 작동하는지 검증할 때 사용합니다.",
  "access": "텔레그램 채널 접근 권한 관리 — 페어링 승인, 허용 목록 편집, DM/그룹 설정",
  "configure": "텔레그램 채널 설정 — 봇 토큰 저장 및 접근 정책 검토",
};

const AGENT_NAME_KO = {
  "architect": "아키텍트",
  "build-error-resolver": "빌드 오류 해결사",
  "chief-of-staff": "비서실장",
  "code-architect": "코드 설계자",
  "code-explorer": "코드 탐색가",
  "code-reviewer": "코드 리뷰어",
  "code-simplifier": "코드 단순화기",
  "comment-analyzer": "주석 분석가",
  "conversation-analyzer": "대화 분석가",
  "cpp-build-resolver": "C++ 빌드 해결사",
  "cpp-reviewer": "C++ 코드 리뷰어",
  "csharp-reviewer": "C# 코드 리뷰어",
  "dart-build-resolver": "Dart 빌드 해결사",
  "database-reviewer": "DB 리뷰어",
  "doc-updater": "문서 업데이터",
  "docs-lookup": "문서 검색기",
  "e2e-runner": "E2E 테스트 실행기",
  "flutter-reviewer": "Flutter 코드 리뷰어",
  "gan-evaluator": "GAN 평가자",
  "gan-generator": "GAN 생성기",
  "gan-planner": "GAN 기획자",
  "go-build-resolver": "Go 빌드 해결사",
  "go-reviewer": "Go 코드 리뷰어",
  "gsd-advisor-researcher": "GSD 자문 리서처",
  "gsd-assumptions-analyzer": "GSD 가정 분석가",
  "gsd-code-fixer": "GSD 코드 수정기",
  "gsd-code-reviewer": "GSD 코드 리뷰어",
  "gsd-codebase-mapper": "GSD 코드베이스 매퍼",
  "gsd-debugger": "GSD 디버거",
  "gsd-doc-verifier": "GSD 문서 검증기",
  "gsd-doc-writer": "GSD 문서 작성기",
  "gsd-executor": "GSD 실행기",
  "gsd-integration-checker": "GSD 통합 검사기",
  "gsd-intel-updater": "GSD 인텔 업데이터",
  "gsd-nyquist-auditor": "GSD 나이퀴스트 감사관",
  "gsd-phase-researcher": "GSD 단계 리서처",
  "gsd-plan-checker": "GSD 계획 검사기",
  "gsd-planner": "GSD 기획자",
  "gsd-project-researcher": "GSD 프로젝트 리서처",
  "gsd-research-synthesizer": "GSD 리서치 종합가",
  "gsd-roadmapper": "GSD 로드맵 작성기",
  "gsd-security-auditor": "GSD 보안 감사관",
  "gsd-ui-auditor": "GSD UI 감사관",
  "gsd-ui-checker": "GSD UI 검사기",
  "gsd-ui-researcher": "GSD UI 리서처",
  "gsd-user-profiler": "GSD 사용자 프로파일러",
  "gsd-verifier": "GSD 검증가",
  "harness-optimizer": "하네스 최적화기",
  "healthcare-reviewer": "헬스케어 리뷰어",
  "java-build-resolver": "Java 빌드 해결사",
  "java-reviewer": "Java 코드 리뷰어",
  "kotlin-build-resolver": "Kotlin 빌드 해결사",
  "kotlin-reviewer": "Kotlin 코드 리뷰어",
  "loop-operator": "루프 운영자",
  "opensource-forker": "오픈소스 포커",
  "opensource-packager": "오픈소스 패키저",
  "opensource-sanitizer": "오픈소스 정리기",
  "performance-optimizer": "성능 최적화기",
  "planner": "플래너",
  "pr-test-analyzer": "PR 테스트 분석가",
  "python-reviewer": "Python 코드 리뷰어",
  "pytorch-build-resolver": "PyTorch 빌드 해결사",
  "refactor-cleaner": "리팩토링 정리기",
  "rust-build-resolver": "Rust 빌드 해결사",
  "rust-reviewer": "Rust 코드 리뷰어",
  "security-reviewer": "보안 리뷰어",
  "seo-specialist": "SEO 전문가",
  "silent-failure-hunter": "숨은 실패 추적기",
  "tdd-guide": "TDD 가이드",
  "type-design-analyzer": "타입 디자인 분석가",
  "typescript-reviewer": "TypeScript 코드 리뷰어",
  "pm-po": "PM/PO",
  "backend": "백엔드",
  "frontend": "프론트엔드",
  "ui-ux": "UI/UX",
  "qa-ops": "QA/운영",
  "marketing-copy": "마케팅 카피",
};

const CONNECTOR_TOOL_KO = {
  "search": "검색",
  "fetch": "가져오기",
  "create-pages": "페이지 생성",
  "update-page": "페이지 수정",
  "create-database": "DB 생성",
  "create-view": "뷰 생성",
  "update-view": "뷰 수정",
  "get-comments": "댓글 조회",
  "create-comment": "댓글 작성",
  "duplicate-page": "페이지 복제",
  "move-pages": "페이지 이동",
  "get-teams": "팀 조회",
  "get-users": "사용자 조회",
  "send-message": "메시지 보내기",
  "read-channel": "채널 읽기",
  "read-thread": "스레드 읽기",
  "search-public": "공개 검색",
  "search-channels": "채널 검색",
  "search-users": "사용자 검색",
  "create-canvas": "캔버스 생성",
  "read-canvas": "캔버스 읽기",
  "update-canvas": "캔버스 수정",
  "schedule-message": "메시지 예약",
  "search-messages": "메시지 검색",
  "read-message": "메시지 읽기",
  "create-draft": "초안 작성",
  "list-drafts": "초안 목록",
  "list-labels": "라벨 목록",
  "get-profile": "프로필 조회",
  "list-events": "일정 목록",
  "create-event": "일정 생성",
  "update-event": "일정 수정",
  "delete-event": "일정 삭제",
  "get-event": "일정 조회",
  "list-calendars": "캘린더 목록",
  "find-meeting-times": "회의 시간 찾기",
  "find-my-free-time": "빈 시간 찾기",
  "respond-to-event": "일정 응답",
  "generate-design": "디자인 생성",
  "get-design": "디자인 조회",
  "export-design": "디자인 내보내기",
  "search-designs": "디자인 검색",
  "create-folder": "폴더 생성",
  "upload-asset": "에셋 업로드",
  "list-brand-kits": "브랜드 킷 목록",
  "resize-design": "디자인 크기 변경",
  "comment-on-design": "디자인 댓글",
  "use-figma": "Figma 사용",
  "get-design-context": "디자인 컨텍스트",
  "get-screenshot": "스크린샷",
  "get-metadata": "메타데이터",
  "search-design-system": "디자인 시스템 검색",
  "generate-diagram": "다이어그램 생성",
  "create-new-file": "새 파일 생성",
  "code-connect": "코드 연결",
  "get-variable-defs": "변수 정의 조회",
};


/* ───────────────────────────── 스타일 ─────────────────────────── */
const S = {
  // layout
  root: {
    minHeight: "100vh",
    background: "#09090b",
    color: "#fafafa",
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
  },
  container: { maxWidth: 1100, margin: "0 auto", padding: "2rem 1.5rem" },

  // header
  header: { display: "flex", alignItems: "center", gap: 12, marginBottom: 32 },
  logo: {
    width: 40, height: 40, borderRadius: 12,
    background: "linear-gradient(135deg,#a78bfa,#6d28d9)",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 20, fontWeight: 700, color: "#fff",
  },
  headerTitle: { fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em" },
  headerSub: { fontSize: 13, color: "#71717a", marginTop: 2 },

  // nav
  nav: {
    display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 20,
    borderBottom: "1px solid #27272a", paddingBottom: 12,
  },
  navBtn: (active) => ({
    padding: "7px 13px", borderRadius: 8, border: "none",
    background: active ? "#a78bfa22" : "transparent",
    color: active ? "#a78bfa" : "#a1a1aa",
    fontWeight: active ? 600 : 400, fontSize: 13,
    cursor: "pointer", display: "flex", alignItems: "center", gap: 5,
    transition: "all .15s", whiteSpace: "nowrap",
  }),

  // card
  card: {
    background: "#18181b", borderRadius: 16, border: "1px solid #27272a",
    padding: 24, marginBottom: 16,
  },
  cardTitle: { fontSize: 16, fontWeight: 600, marginBottom: 12 },
  badge: (bg = "#a78bfa22", fg = "#a78bfa") => ({
    display: "inline-block", padding: "2px 10px", borderRadius: 9999,
    fontSize: 11, fontWeight: 600, background: bg, color: fg,
    marginRight: 6,
  }),

  // stat grid
  statGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12, marginBottom: 24 },
  statCard: {
    background: "#18181b", borderRadius: 14, border: "1px solid #27272a",
    padding: "20px 22px",
  },
  statLabel: { fontSize: 12, color: "#71717a", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" },
  statValue: { fontSize: 28, fontWeight: 700, color: "#fafafa" },

  // section accordion
  sectionHeader: (open) => ({
    display: "flex", justifyContent: "space-between", alignItems: "center",
    padding: "14px 18px", cursor: "pointer", userSelect: "none",
    borderRadius: open ? "12px 12px 0 0" : 12,
    background: "#27272a55",
    transition: "background .15s",
  }),
  sectionTitle: { fontSize: 15, fontWeight: 600 },
  sectionBody: {
    padding: "12px 18px 18px", background: "#27272a33",
    borderRadius: "0 0 12px 12px",
  },
  ruleItem: {
    padding: "8px 12px", borderRadius: 8, background: "#09090b",
    marginBottom: 6, fontSize: 13, lineHeight: 1.6, color: "#d4d4d8",
    border: "1px solid #27272a",
  },

  // buttons
  btnPrimary: {
    padding: "8px 18px", borderRadius: 8, border: "none",
    background: "#a78bfa", color: "#09090b", fontWeight: 600,
    fontSize: 13, cursor: "pointer", transition: "opacity .15s",
  },
  btnSecondary: {
    padding: "8px 18px", borderRadius: 8,
    border: "1px solid #3f3f46", background: "transparent",
    color: "#d4d4d8", fontWeight: 500, fontSize: 13,
    cursor: "pointer", transition: "all .15s",
  },
  btnDanger: {
    padding: "4px 10px", borderRadius: 6, border: "none",
    background: "#ef444433", color: "#f87171", fontWeight: 600,
    fontSize: 12, cursor: "pointer",
  },
  btnSmall: {
    padding: "4px 12px", borderRadius: 6, border: "none",
    background: "#a78bfa33", color: "#a78bfa", fontWeight: 600,
    fontSize: 12, cursor: "pointer",
  },
  btnFolder: {
    padding: "3px 10px", borderRadius: 6, border: "1px solid #3f3f46",
    background: "transparent", color: "#71717a", fontSize: 11,
    cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4,
    transition: "all .15s",
  },

  // edit mode
  editTextarea: {
    width: "100%", minHeight: 60, padding: 10, borderRadius: 8,
    background: "#09090b", color: "#fafafa", border: "1px solid #3f3f46",
    fontFamily: "inherit", fontSize: 13, resize: "vertical",
    outline: "none", lineHeight: 1.6, boxSizing: "border-box",
  },
  editTitleInput: {
    background: "transparent", border: "1px solid #3f3f46",
    borderRadius: 8, color: "#fafafa", fontSize: 15, fontWeight: 600,
    padding: "6px 12px", outline: "none", width: "100%",
    boxSizing: "border-box",
  },

  // settings editor
  settingsEditor: (hasError) => ({
    width: "100%", minHeight: 400, padding: 16, borderRadius: 12,
    background: "#09090b", color: "#a3e635",
    border: `2px solid ${hasError ? "#ef4444" : "#27272a"}`,
    fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace",
    fontSize: 13, resize: "vertical", outline: "none", lineHeight: 1.7,
    boxSizing: "border-box", tabSize: 2,
  }),

  // skill card
  skillCard: {
    background: "#18181b", borderRadius: 14, border: "1px solid #27272a",
    padding: 20, marginBottom: 12, transition: "border-color .15s",
  },
  skillName: { fontSize: 15, fontWeight: 600, marginBottom: 4 },
  skillDesc: { fontSize: 13, color: "#a1a1aa", marginBottom: 8, lineHeight: 1.5 },
  skillPath: { fontSize: 11, color: "#71717a", fontFamily: "monospace" },
  skillContent: {
    marginTop: 12, padding: 14, borderRadius: 10, background: "#09090b",
    border: "1px solid #27272a", fontSize: 12, color: "#d4d4d8",
    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
    whiteSpace: "pre-wrap", lineHeight: 1.6, maxHeight: 300, overflowY: "auto",
  },

  // connector
  connectorGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 12 },
  connectorCard: (borderColor) => ({
    background: "#18181b", borderRadius: 14,
    border: `1px solid ${borderColor || "#27272a"}`,
    padding: 18, display: "flex", alignItems: "center", gap: 14,
  }),
  connectorIcon: (bg) => ({
    width: 44, height: 44, borderRadius: 12, background: bg || "#27272a",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 22, flexShrink: 0,
  }),

  // plugin
  pluginCard: {
    background: "#18181b", borderRadius: 14, border: "1px solid #27272a",
    padding: 18, marginBottom: 10,
  },

  // toast
  toastContainer: {
    position: "fixed", top: 20, right: 20, zIndex: 9999,
    display: "flex", flexDirection: "column", gap: 8,
  },
  toast: (type) => ({
    padding: "12px 22px", borderRadius: 10,
    background: type === "success" ? "#16a34a" : "#dc2626",
    color: "#fff", fontSize: 14, fontWeight: 500,
    boxShadow: "0 4px 24px #0008",
    animation: "fadeIn .2s ease",
  }),

  // modal
  modalOverlay: {
    position: "fixed", inset: 0, background: "#000a", zIndex: 10000,
    display: "flex", alignItems: "center", justifyContent: "center",
  },
  modalBox: {
    background: "#18181b", borderRadius: 16, border: "1px solid #27272a",
    padding: 28, maxWidth: 420, width: "90%",
  },
  modalMessage: { fontSize: 15, lineHeight: 1.6, marginBottom: 22, color: "#d4d4d8" },
  modalButtons: { display: "flex", justifyContent: "flex-end", gap: 10 },
  modalCancel: {
    padding: "8px 20px", borderRadius: 8,
    border: "1px solid #3f3f46", background: "transparent",
    color: "#a1a1aa", fontWeight: 500, fontSize: 14, cursor: "pointer",
  },
  modalConfirm: {
    padding: "8px 20px", borderRadius: 8, border: "none",
    background: "#a78bfa", color: "#09090b",
    fontWeight: 600, fontSize: 14, cursor: "pointer",
  },

  // loading
  loader: {
    display: "flex", alignItems: "center", justifyContent: "center",
    height: 200, color: "#71717a", fontSize: 15,
  },

  // error inline
  errorText: { color: "#f87171", fontSize: 12, marginTop: 6 },

  // flex utils
  row: { display: "flex", alignItems: "center", gap: 8 },
  spaceBetween: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  gap8: { display: "flex", gap: 8, flexWrap: "wrap" },
  mt8: { marginTop: 8 },
  mt16: { marginTop: 16 },
  mb8: { marginBottom: 8 },

  // guide styles
  guideSection: { marginBottom: 32 },
  guideSectionTitle: { fontSize: 17, fontWeight: 700, marginBottom: 16 },
  guideSectionDesc: { fontSize: 13, color: "#a1a1aa", marginBottom: 16, lineHeight: 1.6 },
  guideGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 12 },
  guideCard: {
    background: "#18181b", borderRadius: 14, border: "1px solid #27272a",
    padding: 20,
  },
  templatePreview: {
    fontSize: 11, color: "#71717a", background: "#09090b",
    padding: 12, borderRadius: 8, border: "1px solid #27272a",
    whiteSpace: "pre-wrap", lineHeight: 1.5, margin: "12px 0",
    maxHeight: 120, overflowY: "auto",
    fontFamily: "'JetBrains Mono', monospace",
  },
  structurePreview: {
    fontSize: 13, color: "#a3e635", background: "#09090b",
    padding: 16, borderRadius: 10, border: "1px solid #27272a",
    fontFamily: "'JetBrains Mono', monospace",
    lineHeight: 1.7, whiteSpace: "pre",
  },
  progressBar: {
    height: 6, borderRadius: 3, background: "#27272a", overflow: "hidden", marginBottom: 16,
  },
  progressFill: (pct) => ({
    height: "100%", borderRadius: 3, width: `${pct}%`,
    background: "linear-gradient(90deg, #a78bfa, #6d28d9)",
    transition: "width .3s",
  }),
  checkItem: {
    display: "flex", alignItems: "center", gap: 10,
    padding: "8px 12px", borderRadius: 8, background: "#09090b",
    marginBottom: 4, fontSize: 13, color: "#d4d4d8",
    border: "1px solid #27272a", cursor: "pointer",
  },
  checkBox: (checked) => ({
    width: 18, height: 18, borderRadius: 5, flexShrink: 0,
    border: checked ? "none" : "2px solid #3f3f46",
    background: checked ? "#a78bfa" : "transparent",
    display: "flex", alignItems: "center", justifyContent: "center",
    color: "#09090b", fontSize: 12, fontWeight: 700,
  }),
  profileCard: {
    background: "#18181b", borderRadius: 14, border: "1px solid #27272a",
    padding: 20, marginBottom: 12,
  },
};

/* ──────────────────────── 유틸 / 훅 ──────────────────────────── */
function useFetch(url) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    fetch(API + url)
      .then((r) => { if (!r.ok) throw new Error(r.statusText); return r.json(); })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [url]);
  useEffect(reload, [reload]);
  return { data, loading, error, reload, setData };
}

function useToast() {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);
  const add = useCallback((msg, type = "success") => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);
  return { toasts, add };
}

async function openFolder(folderPath) {
  try {
    await fetch("/api/open-folder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folderPath }),
    });
  } catch {}
}

/* ──────────────────── 공통 컴포넌트 ──────────────────────────── */
function Toast({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div style={S.toastContainer}>
      {toasts.map((t) => (
        <div key={t.id} style={S.toast(t.type)}>{t.msg}</div>
      ))}
    </div>
  );
}

function ConfirmModal({ show, message, onConfirm, onCancel }) {
  if (!show) return null;
  return (
    <div style={S.modalOverlay}>
      <div style={S.modalBox}>
        <div style={S.modalMessage}>{message}</div>
        <div style={S.modalButtons}>
          <button onClick={onCancel} style={S.modalCancel}>취소</button>
          <button onClick={onConfirm} style={S.modalConfirm}>확인</button>
        </div>
      </div>
    </div>
  );
}

function Loader() {
  return <div style={S.loader}>데이터를 불러오는 중...</div>;
}

/* ──────────────────── 개요 패널 ──────────────────────────────── */
function OverviewPanel({ claudeMd, skills, connectors, plugins, settings, hooks, agents }) {
  const sectionCount = claudeMd?.sections?.length ?? 0;
  const ruleCount = claudeMd?.sections?.reduce((n, s) => n + (s.content?.length ?? 0), 0) ?? 0;
  const skillCount = Array.isArray(skills) ? skills.length : 0;
  const connectorCount = Array.isArray(connectors)
    ? connectors.length
    : (connectors?.platform?.length ?? 0) + (connectors?.local?.length ?? 0);
  const pluginCount = Array.isArray(plugins)
    ? plugins.length
    : plugins && typeof plugins === "object"
      ? Object.keys(plugins).length
      : 0;
  const hookCount = hooks?.hooks?.length ?? 0;
  const agentCount = Array.isArray(agents?.agents) ? agents.agents.length : 0;

  const stats = [
    { label: "지침 섹션", value: sectionCount, accent: "#a78bfa" },
    { label: "규칙 수", value: ruleCount, accent: "#60a5fa" },
    { label: "스킬", value: skillCount, accent: "#34d399" },
    { label: "커넥터", value: connectorCount, accent: "#fbbf24" },
    { label: "플러그인", value: pluginCount, accent: "#f472b6" },
    { label: "훅", value: hookCount, accent: "#fbbf24" },
    { label: "에이전트", value: agentCount, accent: "#f472b6" },
  ];

  return (
    <div>
      <div style={S.statGrid}>
        {stats.map((s) => (
          <div key={s.label} style={S.statCard}>
            <div style={S.statLabel}>{s.label}</div>
            <div style={{ ...S.statValue, color: s.accent }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* CLAUDE.md 원본 미리보기 */}
      {claudeMd?.raw && (
        <div style={S.card}>
          <div style={S.cardTitle}>CLAUDE.md 미리보기</div>
          <pre style={{
            fontSize: 12, color: "#a1a1aa", whiteSpace: "pre-wrap",
            lineHeight: 1.7, maxHeight: 320, overflowY: "auto",
            background: "#09090b", padding: 16, borderRadius: 10,
            border: "1px solid #27272a",
          }}>
            {claudeMd.raw}
          </pre>
        </div>
      )}

      {/* settings 요약 */}
      {settings && (
        <div style={S.card}>
          <div style={S.cardTitle}>설정 요약</div>
          <div style={{ fontSize: 13, color: "#a1a1aa", lineHeight: 1.7 }}>
            {typeof settings === "object" && (
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                {Object.entries(settings).slice(0, 10).map(([k, v]) => (
                  <li key={k}>
                    <span style={{ color: "#a78bfa" }}>{k}</span>:{" "}
                    <span style={{ color: "#d4d4d8" }}>
                      {typeof v === "object" ? JSON.stringify(v).slice(0, 80) + "..." : String(v)}
                    </span>
                  </li>
                ))}
                {Object.keys(settings).length > 10 && (
                  <li style={{ color: "#71717a" }}>... 외 {Object.keys(settings).length - 10}개 항목</li>
                )}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ──────────────────── 프로젝트 지침 컴포넌트 ────────────────── */
function ProjectDirectivesContent({ toast }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState(null);
  const [editingProject, setEditingProject] = useState(null);
  const [editSections, setEditSections] = useState([]);
  const [saving, setSaving] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(null);
  const [createTemplate, setCreateTemplate] = useState("app");
  const [createName, setCreateName] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [settingsProject, setSettingsProject] = useState(null);
  const [projectConfig, setProjectConfig] = useState(null);
  const [configLoading, setConfigLoading] = useState(false);
  const [showClone, setShowClone] = useState(null);
  const [cloneTarget, setCloneTarget] = useState("");
  const [cloneItems, setCloneItems] = useState(new Set(["claude-md"]));
  const [cloning, setCloning] = useState(false);
  const [recommendProject, setRecommendProject] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [recommending, setRecommending] = useState(false);
  const [selectedRecs, setSelectedRecs] = useState(new Set());

  const loadProjects = () => {
    setLoading(true);
    fetch(API + "/api/projects")
      .then((r) => r.json())
      .then((data) => setProjects(data.projects || []))
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  };
  useEffect(loadProjects, []);

  // 카테고리별 그룹핑
  const grouped = {};
  projects.forEach((p) => {
    const cat = p.category || "기타";
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(p);
  });

  // 편집 헬퍼
  const startEdit = (p) => {
    setEditingProject(p.path);
    setEditSections(JSON.parse(JSON.stringify(p.sections || [])));
  };

  const updateEditTitle = (si, title) => {
    setEditSections((prev) => {
      const next = [...prev];
      next[si] = { ...next[si], title };
      return next;
    });
  };
  const updateEditRule = (si, ri, text) => {
    setEditSections((prev) => {
      const next = [...prev];
      const content = [...next[si].content];
      content[ri] = text;
      next[si] = { ...next[si], content };
      return next;
    });
  };
  const removeEditRule = (si, ri) => {
    setEditSections((prev) => {
      const next = [...prev];
      next[si] = { ...next[si], content: next[si].content.filter((_, j) => j !== ri) };
      return next;
    });
  };
  const addEditRule = (si) => {
    setEditSections((prev) => {
      const next = [...prev];
      next[si] = { ...next[si], content: [...next[si].content, ""] };
      return next;
    });
  };
  const removeEditSection = (si) => {
    setEditSections((prev) => prev.filter((_, j) => j !== si));
  };
  const addEditSection = () => {
    setEditSections((prev) => [...prev, { title: "새 섹션", content: [""] }]);
  };

  const saveProject = async (projectPath) => {
    setSaving(true);
    try {
      const res = await fetch(API + "/api/projects/claude-md", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectPath, sections: editSections }),
      });
      if (!res.ok) throw new Error(res.statusText);
      toast("프로젝트 지침이 저장되었습니다.", "success");
      setEditingProject(null);
      loadProjects();
    } catch (e) {
      toast("저장 실패: " + e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const analyzeProject = async (projectPath) => {
    setAnalyzing(true);
    setAnalysisResult(null);
    try {
      const res = await fetch(API + "/api/projects/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectPath }),
      });
      if (!res.ok) throw new Error(res.statusText);
      const data = await res.json();
      setAnalysisResult(data);
      if (data.suggestedTemplate) setCreateTemplate(data.suggestedTemplate);
      if (data.name) setCreateName(data.name);
    } catch (e) {
      toast("분석 실패: " + e.message, "error");
    } finally {
      setAnalyzing(false);
    }
  };

  const createClaudeMd = async () => {
    const p = showCreateModal;
    try {
      const res = await fetch(API + "/api/projects/create-claude-md", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectPath: p.path,
          template: createTemplate,
          projectName: createName || p.name,
          autoFill: analysisResult ? {
            stack: analysisResult.stack,
            commands: analysisResult.commands,
            structure: analysisResult.structure,
            deployUrl: analysisResult.deployUrl,
          } : undefined,
        }),
      });
      if (!res.ok) throw new Error(res.statusText);
      toast("프로젝트 지침이 생성되었습니다.", "success");
      setShowCreateModal(null);
      loadProjects();
    } catch (e) {
      toast("생성 실패: " + e.message, "error");
    }
  };

  const deleteProjectClaudeMd = async (projectPath) => {
    try {
      const res = await fetch("/api/projects/claude-md", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectPath }),
      });
      if (!res.ok) throw new Error(res.statusText);
      toast("프로젝트 지침이 삭제되었습니다.", "success");
      setDeleteConfirm(null);
      loadProjects();
    } catch (e) {
      toast("삭제 실패: " + e.message, "error");
    }
  };

  const loadProjectConfig = async (projectPath) => {
    setConfigLoading(true);
    try {
      const res = await fetch(`/api/projects/settings?project=${encodeURIComponent(projectPath)}`);
      const data = await res.json();
      setProjectConfig(data);
      setSettingsProject(projectPath);
    } catch {} finally { setConfigLoading(false); }
  };

  const cloneConfig = async () => {
    if (!showClone || !cloneTarget) return;
    setCloning(true);
    try {
      const res = await fetch("/api/clone-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: showClone,
          target: cloneTarget,
          items: [...cloneItems],
        }),
      });
      const data = await res.json();
      const okCount = data.results?.filter(r => r.status === "ok").length || 0;
      toast(`${okCount}개 항목이 복제되었습니다.`, "success");
      setShowClone(null);
      loadProjects();
    } catch (e) {
      toast("복제 실패: " + e.message, "error");
    } finally { setCloning(false); }
  };

  const loadRecommendations = async (projectPath) => {
    setRecommending(true);
    setRecommendations([]);
    setSelectedRecs(new Set());
    try {
      const res = await fetch("/api/projects/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectPath }),
      });
      const data = await res.json();
      setRecommendations(data.recommendations || []);
      setRecommendProject(projectPath);
      // 기본적으로 high 우선순위 항목 선택
      setSelectedRecs(new Set((data.recommendations || []).filter(r => r.priority === "high").map(r => r.id)));
    } catch {} finally { setRecommending(false); }
  };

  const applyRecommendations = async (projectPath) => {
    const selected = recommendations.filter(r => selectedRecs.has(r.id));
    if (selected.length === 0) return;

    // 기존 CLAUDE.md에 추가
    const appendContent = selected.map(r => r.content).join('\n\n');

    try {
      // projects API에서 가져옴
      const projRes = await fetch("/api/projects");
      const projData = await projRes.json();
      const proj = (projData.projects || []).find(p => p.path === projectPath);

      const existingContent = proj?.raw || '';
      const newContent = existingContent ? existingContent + '\n\n' + appendContent : appendContent;

      const putRes = await fetch("/api/projects/claude-md", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectPath, raw: newContent }),
      });
      if (!putRes.ok) throw new Error(putRes.statusText);

      toast(`${selected.length}개 추천 지침이 적용되었습니다.`, "success");
      setRecommendProject(null);
      loadProjects();
    } catch (e) {
      toast("적용 실패: " + e.message, "error");
    }
  };

  if (loading) return <Loader />;

  if (projects.length === 0) {
    return (
      <div style={S.card}>
        <div style={{ color: "#71717a", textAlign: "center", padding: 40 }}>
          등록된 프로젝트가 없습니다.
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ ...S.spaceBetween, marginBottom: 16 }}>
        <div style={S.cardTitle}>프로젝트별 CLAUDE.md 지침</div>
        <span style={S.badge("#3b82f622", "#60a5fa")}>{projects.length}개 프로젝트</span>
      </div>

      {Object.entries(grouped).map(([category, categoryProjects]) => (
        <div key={category} style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#a1a1aa", marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
            <span>{category}</span>
            <span style={S.badge("#27272a", "#71717a")}>{categoryProjects.length}</span>
          </div>

          {categoryProjects.map((p) => (
            <div key={p.path} style={{ ...S.card, padding: 0, overflow: "hidden" }}>
              <div
                style={{ ...S.sectionHeader(selectedProject === p.path), cursor: "pointer" }}
                onClick={() => setSelectedProject(selectedProject === p.path ? null : p.path)}
              >
                <div style={S.row}>
                  <span style={{ fontSize: 12, color: "#71717a" }}>
                    {selectedProject === p.path ? "▼" : "▶"}
                  </span>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{p.name}</span>
                  <span style={{ fontSize: 11, color: "#52525b", marginLeft: 6 }}>
                    {p.path.replace(/^\/Users\/[^/]+\//, "~/")}
                  </span>
                  <span style={S.badge(
                    p.hasClaudeMd ? "#16a34a33" : "#ef444433",
                    p.hasClaudeMd ? "#4ade80" : "#f87171"
                  )}>
                    {p.hasClaudeMd ? "지침 있음" : "지침 없음"}
                  </span>
                </div>
                <div style={S.row} onClick={(e) => e.stopPropagation()}>
                  <button style={S.btnFolder} onClick={() => openFolder(p.path)}>📂</button>
                  {p.hasClaudeMd ? (
                    <>
                      <button
                        style={S.btnSmall}
                        onClick={() => editingProject === p.path ? setEditingProject(null) : startEdit(p)}
                      >
                        {editingProject === p.path ? "편집 종료" : "편집"}
                      </button>
                      <button style={S.btnDanger} onClick={() => setDeleteConfirm(p.path)}>삭제</button>
                      {editingProject === p.path && (
                        <button style={S.btnPrimary} onClick={() => saveProject(p.path)} disabled={saving}>
                          {saving ? "저장 중..." : "저장"}
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      style={S.btnPrimary}
                      onClick={() => {
                        setShowCreateModal(p);
                        setCreateName(p.name);
                        setCreateTemplate(
                          p.category === "Cowork 프로젝트" ? "marketing"
                            : p.category === "공통 봇" ? "bot"
                            : "app"
                        );
                        setAnalysisResult(null);
                      }}
                    >
                      + 지침 생성
                    </button>
                  )}
                  <button style={S.btnSmall} onClick={(e) => { e.stopPropagation(); loadProjectConfig(p.path); }}>
                    ⚙️ 설정
                  </button>
                  <button style={S.btnSmall} onClick={(e) => { e.stopPropagation(); setShowClone(p.path); setCloneTarget(""); setCloneItems(new Set(["claude-md"])); }}>
                    📋 복제
                  </button>
                  <button style={{ ...S.btnSmall, color: "#fbbf24", borderColor: "#fbbf2444" }}
                    onClick={(e) => { e.stopPropagation(); loadRecommendations(p.path); }}>
                    {recommending && recommendProject === p.path ? "분석 중..." : "💡 추천"}
                  </button>
                </div>
              </div>

              {selectedProject === p.path && (
                <div style={S.sectionBody}>
                  <div style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "8px 14px", borderRadius: 8,
                    background: "#18181b", border: "1px solid #27272a",
                    marginBottom: 12, fontSize: 12,
                  }}>
                    <span>📁</span>
                    <div>
                      <div style={{ color: "#71717a" }}>
                        적용 경로: <code style={{ color: "#a1a1aa", fontSize: 11 }}>{p.path}</code>
                      </div>
                      {p.claudeMdPath && (
                        <div style={{ color: "#52525b", marginTop: 2, fontSize: 11 }}>
                          지침 파일: <code style={{ color: "#71717a" }}>{p.claudeMdPath.replace(p.path + '/', '')}</code>
                        </div>
                      )}
                    </div>
                  </div>
                  {/* 읽기 모드 */}
                  {p.hasClaudeMd && editingProject !== p.path && (
                    (p.sections || []).length > 0 ? (
                      (p.sections || []).map((sec, si) => (
                        <div key={si} style={{ marginBottom: 12 }}>
                          <div style={{ fontSize: 14, fontWeight: 600, color: "#a78bfa", marginBottom: 6 }}>{sec.title}</div>
                          {(sec.content || []).map((rule, ri) => (
                            <div key={ri} style={S.ruleItem}>{rule}</div>
                          ))}
                        </div>
                      ))
                    ) : (
                      <div style={{ color: "#71717a", fontSize: 13 }}>섹션이 비어있습니다.</div>
                    )
                  )}

                  {/* 편집 모드 */}
                  {editingProject === p.path && (
                    <div>
                      {editSections.map((sec, si) => (
                        <div key={si} style={{ marginBottom: 16, padding: 12, background: "#09090b", borderRadius: 10, border: "1px solid #27272a" }}>
                          <div style={{ ...S.row, marginBottom: 10 }}>
                            <input
                              style={{ ...S.editTitleInput, flex: 1 }}
                              value={sec.title}
                              onChange={(e) => updateEditTitle(si, e.target.value)}
                              placeholder="섹션 제목"
                            />
                            <button style={S.btnDanger} onClick={() => removeEditSection(si)}>섹션 삭제</button>
                          </div>
                          {(sec.content || []).map((rule, ri) => (
                            <div key={ri} style={{ ...S.row, marginBottom: 8, alignItems: "flex-start" }}>
                              <textarea
                                style={{ ...S.editTextarea, flex: 1 }}
                                value={rule}
                                onChange={(e) => updateEditRule(si, ri, e.target.value)}
                                rows={2}
                              />
                              <button style={S.btnDanger} onClick={() => removeEditRule(si, ri)} title="규칙 삭제">
                                ✕
                              </button>
                            </div>
                          ))}
                          <button style={{ ...S.btnSecondary, marginTop: 4 }} onClick={() => addEditRule(si)}>
                            + 규칙 추가
                          </button>
                        </div>
                      ))}
                      <button style={{ ...S.btnSecondary, marginTop: 8 }} onClick={addEditSection}>
                        + 새 섹션
                      </button>
                    </div>
                  )}

                  {/* 지침 없음 안내 */}
                  {!p.hasClaudeMd && (
                    <div style={{ textAlign: "center", padding: 24, color: "#71717a" }}>
                      이 프로젝트에 CLAUDE.md 지침이 없습니다. "지침 생성" 버튼으로 만들어보세요.
                    </div>
                  )}

                  {/* 추가 파일 */}
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "#71717a", marginBottom: 6 }}>추가 파일</div>
                    {EXTRA_FILES.map(f => (
                      <ExtraFileEditor key={f.name} fileInfo={f} project={p.path} toast={toast} />
                    ))}
                  </div>

                  {/* 프로젝트 설정 패널 */}
                  {settingsProject === p.path && projectConfig && (
                    <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: "#09090b", border: "1px solid #27272a" }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: "#a78bfa", marginBottom: 10 }}>⚙️ 프로젝트 설정</div>

                      {/* 프로젝트 훅 */}
                      <div style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: "#fbbf24", marginBottom: 6 }}>
                          🪝 프로젝트 훅 ({Object.keys(projectConfig.settings?.hooks || {}).length}개 이벤트)
                        </div>
                        {Object.keys(projectConfig.settings?.hooks || {}).length === 0 ? (
                          <div style={{ fontSize: 10, color: "#52525b" }}>프로젝트 훅 없음 (글로벌 훅만 적용 중)</div>
                        ) : (
                          Object.entries(projectConfig.settings.hooks).map(([event, groups]) => (
                            <div key={event} style={{ padding: "4px 8px", borderRadius: 4, background: "#18181b", marginBottom: 4, fontSize: 10, color: "#a1a1aa" }}>
                              <span style={{ color: "#fbbf24", fontWeight: 600 }}>{event}</span> — {groups.length}개 훅
                            </div>
                          ))
                        )}
                      </div>

                      {/* 프로젝트 에이전트 */}
                      <div style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: "#a78bfa", marginBottom: 6 }}>
                          🤖 프로젝트 에이전트 ({projectConfig.agents?.length || 0}개)
                        </div>
                        {(projectConfig.agents || []).length === 0 ? (
                          <div style={{ fontSize: 10, color: "#52525b" }}>프로젝트 에이전트 없음</div>
                        ) : (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                            {projectConfig.agents.map(a => (
                              <span key={a} style={{ padding: "2px 8px", borderRadius: 4, background: "#a78bfa15", color: "#a78bfa", fontSize: 10 }}>🤖 {AGENT_NAME_KO[a] || a}</span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* 프로젝트 스킬 */}
                      <div style={{ marginBottom: 8 }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: "#34d399", marginBottom: 6 }}>
                          ⚡ 프로젝트 스킬 ({projectConfig.skills?.length || 0}개)
                        </div>
                        {(projectConfig.skills || []).length === 0 ? (
                          <div style={{ fontSize: 10, color: "#52525b" }}>프로젝트 스킬 없음</div>
                        ) : (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                            {projectConfig.skills.map(s => (
                              <span key={s} style={{ padding: "2px 8px", borderRadius: 4, background: "#34d39915", color: "#34d399", fontSize: 10 }}>⚡ {s}</span>
                            ))}
                          </div>
                        )}
                      </div>

                      <button style={{ ...S.btnSmall, marginTop: 4 }} onClick={() => setSettingsProject(null)}>닫기</button>
                    </div>
                  )}

                  {/* 추천 지침 패널 */}
                  {recommendProject === p.path && recommendations.length > 0 && (
                    <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: "#09090b", border: "1px solid #fbbf2433" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: "#fbbf24" }}>💡 추천 지침 ({recommendations.length}개)</div>
                        <div style={{ display: "flex", gap: 4 }}>
                          <button style={S.btnPrimary} onClick={() => applyRecommendations(p.path)}
                            disabled={selectedRecs.size === 0}>
                            선택 적용 ({selectedRecs.size})
                          </button>
                          <button style={S.btnSecondary} onClick={() => setRecommendProject(null)}>닫기</button>
                        </div>
                      </div>

                      {recommendations.map(rec => {
                        const selected = selectedRecs.has(rec.id);
                        const priorityColors = { high: "#ef4444", medium: "#fbbf24", low: "#94a3b8" };
                        const priorityLabels = { high: "높음", medium: "보통", low: "낮음" };
                        return (
                          <div key={rec.id} style={{
                            padding: "8px 10px", borderRadius: 6, marginBottom: 4,
                            background: selected ? "#fbbf2411" : "#18181b",
                            border: `1px solid ${selected ? "#fbbf2444" : "#27272a"}`,
                            cursor: "pointer",
                          }} onClick={() => {
                            const next = new Set(selectedRecs);
                            if (next.has(rec.id)) next.delete(rec.id); else next.add(rec.id);
                            setSelectedRecs(next);
                          }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{
                                width: 16, height: 16, borderRadius: 4, flexShrink: 0,
                                border: selected ? "none" : "2px solid #3f3f46",
                                background: selected ? "#fbbf24" : "transparent",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                color: "#09090b", fontSize: 10, fontWeight: 700,
                              }}>{selected && "✓"}</div>
                              <span style={{ fontSize: 14 }}>{rec.icon}</span>
                              <span style={{ fontSize: 12, fontWeight: 600, color: "#e2e8f0" }}>{rec.title}</span>
                              <span style={{
                                padding: "1px 6px", borderRadius: 3, fontSize: 8,
                                background: priorityColors[rec.priority] + "22",
                                color: priorityColors[rec.priority],
                              }}>{priorityLabels[rec.priority]}</span>
                              <span style={{ fontSize: 9, color: "#52525b", marginLeft: "auto" }}>{rec.reason}</span>
                            </div>
                            {selected && (
                              <pre style={{
                                marginTop: 6, padding: 6, borderRadius: 4,
                                background: "#09090b", fontSize: 9, color: "#a1a1aa",
                                whiteSpace: "pre-wrap", lineHeight: 1.4,
                                fontFamily: "'JetBrains Mono', monospace",
                                maxHeight: 80, overflowY: "auto",
                              }}>{rec.content}</pre>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {recommendProject === p.path && recommendations.length === 0 && !recommending && (
                    <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: "#09090b", border: "1px solid #27272a", textAlign: "center", color: "#52525b", fontSize: 11 }}>
                      추가로 추천할 지침이 없습니다. 현재 CLAUDE.md가 잘 구성되어 있습니다. ✅
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      ))}

      {/* 생성 모달 */}
      {showCreateModal && (
        <div style={S.modalOverlay}>
          <div style={S.modalBox}>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>
              프로젝트 지침 생성: {showCreateModal.name}
            </div>
            {/* 자동 분석 */}
            <div style={{ marginBottom: 16 }}>
              <button
                style={{
                  ...S.btnPrimary,
                  width: "100%",
                  padding: "10px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  background: analyzing ? "#6d28d9" : "#a78bfa",
                }}
                onClick={() => analyzeProject(showCreateModal.path)}
                disabled={analyzing}
              >
                {analyzing ? "🔍 프로젝트 분석 중..." : "🔍 프로젝트 자동 분석"}
              </button>

              {analysisResult && (
                <div style={{
                  marginTop: 10, padding: 14, borderRadius: 10,
                  background: "#09090b", border: "1px solid #27272a",
                  fontSize: 12,
                }}>
                  <div style={{ fontWeight: 600, color: "#a78bfa", marginBottom: 8 }}>
                    ✅ 분석 완료 — 감지된 정보가 템플릿에 자동 반영됩니다
                  </div>

                  {/* 기술 스택 */}
                  {Object.keys(analysisResult.stack || {}).length > 0 && (
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ color: "#71717a", marginBottom: 4 }}>기술 스택</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                        {Object.entries(analysisResult.stack).map(([k, v]) => (
                          <span key={k} style={{
                            padding: "2px 8px", borderRadius: 4,
                            background: "#a78bfa15", color: "#a78bfa",
                            fontSize: 11,
                          }}>
                            {v}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 명령어 */}
                  {Object.values(analysisResult.commands || {}).some(Boolean) && (
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ color: "#71717a", marginBottom: 4 }}>감지된 명령어</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                        {Object.entries(analysisResult.commands).filter(([,v]) => v).map(([k, v]) => (
                          <span key={k} style={{
                            padding: "2px 8px", borderRadius: 4,
                            background: "#16a34a15", color: "#4ade80",
                            fontSize: 11, fontFamily: "monospace",
                          }}>
                            {k}: {v}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 디렉토리 */}
                  {(analysisResult.structure || []).length > 0 && (
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ color: "#71717a", marginBottom: 4 }}>디렉토리 구조 ({analysisResult.structure.length}개)</div>
                      <div style={{ fontSize: 11, color: "#52525b" }}>
                        {analysisResult.structure.slice(0, 6).join(' · ')}
                        {analysisResult.structure.length > 6 && ` 외 ${analysisResult.structure.length - 6}개`}
                      </div>
                    </div>
                  )}

                  {/* 배포 URL */}
                  {analysisResult.deployUrl && (
                    <div>
                      <div style={{ color: "#71717a", marginBottom: 2 }}>배포 URL</div>
                      <code style={{ fontSize: 11, color: "#60a5fa" }}>{analysisResult.deployUrl}</code>
                    </div>
                  )}

                  {/* 추천 템플릿 */}
                  <div style={{ marginTop: 8, fontSize: 11, color: "#fbbf24" }}>
                    추천 템플릿: {analysisResult.suggestedTemplate}
                  </div>
                </div>
              )}
            </div>

            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: "#71717a", marginBottom: 6 }}>프로젝트 이름</div>
              <input
                style={S.editTitleInput}
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
              />
            </div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, color: "#71717a", marginBottom: 8 }}>템플릿 선택</div>

              <div style={{ fontSize: 11, color: "#a78bfa", fontWeight: 600, marginBottom: 4 }}>개발</div>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 8 }}>
                {[
                  { id: "app", label: "💻 웹 앱" },
                  { id: "api-server", label: "🔌 API 서버" },
                  { id: "landing-page", label: "🌐 랜딩 페이지" },
                  { id: "bug-fix", label: "🐛 버그 수정 루틴" },
                ].map((t) => (
                  <button
                    key={t.id}
                    style={{
                      ...S.btnSecondary,
                      fontSize: 11,
                      padding: "4px 10px",
                      ...(createTemplate === t.id ? { borderColor: "#a78bfa", color: "#a78bfa" } : {}),
                    }}
                    onClick={() => setCreateTemplate(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div style={{ fontSize: 11, color: "#34d399", fontWeight: 600, marginBottom: 4 }}>콘텐츠/마케팅</div>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 8 }}>
                {[
                  { id: "cowork", label: "📄 Cowork 기본" },
                  { id: "marketing", label: "📣 마케팅 콘텐츠" },
                  { id: "client-project", label: "🤝 클라이언트 납품" },
                  { id: "research", label: "🔍 리서치/분석" },
                ].map((t) => (
                  <button
                    key={t.id}
                    style={{
                      ...S.btnSecondary,
                      fontSize: 11,
                      padding: "4px 10px",
                      ...(createTemplate === t.id ? { borderColor: "#34d399", color: "#34d399" } : {}),
                    }}
                    onClick={() => setCreateTemplate(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div style={{ fontSize: 11, color: "#fbbf24", fontWeight: 600, marginBottom: 4 }}>자동화/운영</div>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 8 }}>
                {[
                  { id: "bot", label: "🤖 봇/어시스턴트" },
                  { id: "assistant", label: "💼 AI 비서" },
                  { id: "automation", label: "⚡ 자동화 작업" },
                  { id: "team-lead", label: "📊 팀 리드/PM" },
                ].map((t) => (
                  <button
                    key={t.id}
                    style={{
                      ...S.btnSecondary,
                      fontSize: 11,
                      padding: "4px 10px",
                      ...(createTemplate === t.id ? { borderColor: "#fbbf24", color: "#fbbf24" } : {}),
                    }}
                    onClick={() => setCreateTemplate(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div style={{ fontSize: 11, color: "#71717a", fontWeight: 600, marginBottom: 4 }}>기타</div>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                {[
                  { id: "data-pipeline", label: "📊 데이터 파이프라인" },
                  { id: "custom", label: "✏️ 직접 작성" },
                ].map((t) => (
                  <button
                    key={t.id}
                    style={{
                      ...S.btnSecondary,
                      fontSize: 11,
                      padding: "4px 10px",
                      ...(createTemplate === t.id ? { borderColor: "#71717a", color: "#a1a1aa" } : {}),
                    }}
                    onClick={() => setCreateTemplate(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <div style={S.modalButtons}>
              <button style={S.modalCancel} onClick={() => setShowCreateModal(null)}>취소</button>
              <button style={S.modalConfirm} onClick={createClaudeMd}>생성</button>
            </div>
          </div>
        </div>
      )}

      {/* 삭제 확인 모달 */}
      {deleteConfirm && (
        <ConfirmModal
          show={true}
          message="이 프로젝트의 CLAUDE.md 지침을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다."
          onConfirm={() => deleteProjectClaudeMd(deleteConfirm)}
          onCancel={() => setDeleteConfirm(null)}
        />
      )}

      {/* 복제 모달 */}
      {showClone && (
        <div style={S.modalOverlay}>
          <div style={{ ...S.modalBox, maxWidth: 480 }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
              📋 설정 복제
            </div>
            <div style={{ fontSize: 12, color: "#71717a", marginBottom: 16 }}>
              {projects.find(p => p.path === showClone)?.name || "소스"} → 다른 프로젝트로 복제
            </div>

            {/* 대상 프로젝트 선택 */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 11, color: "#71717a", marginBottom: 6 }}>대상 프로젝트</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 150, overflowY: "auto" }}>
                {projects.filter(p => p.path !== showClone).map(p => (
                  <button key={p.path}
                    style={{
                      padding: "6px 10px", borderRadius: 6, fontSize: 11,
                      background: cloneTarget === p.path ? "#a78bfa22" : "#09090b",
                      border: `1px solid ${cloneTarget === p.path ? "#a78bfa" : "#27272a"}`,
                      color: cloneTarget === p.path ? "#a78bfa" : "#a1a1aa",
                      cursor: "pointer", textAlign: "left", fontFamily: "inherit",
                    }}
                    onClick={() => setCloneTarget(p.path)}
                  >
                    {p.name} <span style={{ color: "#52525b", fontSize: 9 }}>{p.category}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 복제할 항목 선택 */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 11, color: "#71717a", marginBottom: 6 }}>복제할 항목</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {[
                  { id: "claude-md", label: "📄 CLAUDE.md", color: "#a78bfa" },
                  { id: "hooks", label: "🪝 훅", color: "#fbbf24" },
                  { id: "agents", label: "🤖 에이전트", color: "#60a5fa" },
                  { id: "skills", label: "⚡ 스킬", color: "#34d399" },
                  { id: "plan-md", label: "📐 plan.md", color: "#94a3b8" },
                  { id: "handoff-md", label: "🤝 handoff.md", color: "#94a3b8" },
                  { id: "brand-voice-md", label: "🎤 brand-voice.md", color: "#94a3b8" },
                ].map(item => {
                  const selected = cloneItems.has(item.id);
                  return (
                    <button key={item.id}
                      style={{
                        padding: "4px 10px", borderRadius: 6, fontSize: 10, fontWeight: 600,
                        background: selected ? item.color + "22" : "transparent",
                        border: `1px solid ${selected ? item.color : "#3f3f46"}`,
                        color: selected ? item.color : "#52525b",
                        cursor: "pointer",
                      }}
                      onClick={() => {
                        const next = new Set(cloneItems);
                        if (next.has(item.id)) next.delete(item.id); else next.add(item.id);
                        setCloneItems(next);
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={S.modalButtons}>
              <button style={S.modalCancel} onClick={() => setShowClone(null)}>취소</button>
              <button
                style={{ ...S.modalConfirm, opacity: !cloneTarget || cloneItems.size === 0 ? 0.5 : 1 }}
                onClick={cloneConfig}
                disabled={!cloneTarget || cloneItems.size === 0 || cloning}
              >
                {cloning ? "복제 중..." : `${cloneItems.size}개 항목 복제`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ──────────────── 추가 파일 편집기 (plan/handoff/brand-voice) ──────────────── */
function ExtraFileEditor({ fileInfo, project, toast }) {
  const [content, setContent] = useState("");
  const [exists, setExists] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const loadFile = () => {
    setLoading(true);
    const params = new URLSearchParams({ name: fileInfo.name });
    if (project) params.set("project", project);
    fetch(`/api/extra-file?${params}`)
      .then(r => r.json())
      .then(data => {
        setExists(data.exists);
        setContent(data.content || "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(loadFile, [fileInfo.name, project]);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/extra-file", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: fileInfo.name, project: project || null, content }),
      });
      if (!res.ok) throw new Error(res.statusText);
      setExists(true);
      setEditing(false);
      toast(`${fileInfo.label} 저장 완료`, "success");
    } catch (e) {
      toast("저장 실패: " + e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const createFromTemplate = () => {
    setContent(fileInfo.template);
    setEditing(true);
  };

  const deleteFile = async () => {
    try {
      await fetch("/api/extra-file", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: fileInfo.name, project: project || null }),
      });
      setExists(false);
      setContent("");
      setEditing(false);
      toast(`${fileInfo.label} 삭제 완료`, "success");
    } catch {}
  };

  if (loading) return null;

  return (
    <div style={{
      background: "#18181b", border: "1px solid #27272a", borderRadius: 10,
      padding: 14, marginBottom: 8,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 18 }}>{fileInfo.icon}</span>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>{fileInfo.label}</div>
            <div style={{ fontSize: 10, color: "#71717a" }}>{fileInfo.name}</div>
          </div>
          <span style={{
            padding: "2px 8px", borderRadius: 10, fontSize: 9, fontWeight: 600,
            background: exists ? "#16a34a22" : "#ef444422",
            color: exists ? "#4ade80" : "#f87171",
          }}>
            {exists ? "있음" : "없음"}
          </span>
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          {exists && !editing && (
            <button style={S.btnSmall} onClick={() => setEditing(true)}>편집</button>
          )}
          {!exists && !editing && (
            <button style={S.btnPrimary} onClick={createFromTemplate}>템플릿으로 생성</button>
          )}
          {editing && (
            <>
              <button style={S.btnPrimary} onClick={save} disabled={saving}>{saving ? "저장 중..." : "저장"}</button>
              <button style={S.btnSecondary} onClick={() => { setEditing(false); loadFile(); }}>취소</button>
            </>
          )}
          {exists && !editing && (
            <button style={S.btnDanger} onClick={deleteFile}>삭제</button>
          )}
        </div>
      </div>

      {!exists && !editing && (
        <div style={{ fontSize: 11, color: "#52525b", marginTop: 8 }}>{fileInfo.description}</div>
      )}

      {editing && (
        <textarea
          style={{
            width: "100%", minHeight: 200, padding: 10, borderRadius: 8, marginTop: 10,
            background: "#09090b", color: "#d4d4d8", border: "1px solid #3f3f46",
            fontFamily: "'JetBrains Mono', monospace", fontSize: 12, lineHeight: 1.6,
            resize: "vertical", outline: "none", boxSizing: "border-box",
          }}
          value={content}
          onChange={e => setContent(e.target.value)}
          spellCheck={false}
        />
      )}

      {exists && !editing && content && (
        <pre style={{
          marginTop: 10, padding: 10, borderRadius: 6,
          background: "#09090b", border: "1px solid #27272a",
          fontSize: 11, color: "#a1a1aa", whiteSpace: "pre-wrap",
          lineHeight: 1.6, maxHeight: 150, overflowY: "auto",
          fontFamily: "'JetBrains Mono', monospace",
        }}>{content}</pre>
      )}
    </div>
  );
}

/* ──────────────────── 지침(CLAUDE.md) 패널 ───────────────────── */
function DirectivesPanel({ data, reload, toast }) {
  const [subTab, setSubTab] = useState("global");
  const [sections, setSections] = useState([]);
  const [openIdx, setOpenIdx] = useState(null);
  const [editIdx, setEditIdx] = useState(null);
  const [saving, setSaving] = useState(false);

  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // 프로젝트로 이동 관련 state
  const [moveIdx, setMoveIdx] = useState(null); // 이동할 섹션 인덱스
  const [moveProjects, setMoveProjects] = useState([]);
  const [moveLoading, setMoveLoading] = useState(false);

  const openMoveModal = (sectionIdx) => {
    setMoveIdx(sectionIdx);
    setMoveLoading(true);
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => setMoveProjects(d.projects || []))
      .catch(() => setMoveProjects([]))
      .finally(() => setMoveLoading(false));
  };

  const moveToProject = async (project) => {
    const sec = sections[moveIdx];
    if (!sec) return;
    try {
      // 1) 프로젝트 CLAUDE.md에 섹션 추가
      if (!project.hasClaudeMd) {
        // CLAUDE.md가 없으면 먼저 생성
        const createRes = await fetch("/api/projects/create-claude-md", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ projectPath: project.path, template: "custom", projectName: project.name }),
        });
        if (!createRes.ok) throw new Error("프로젝트 지침 생성 실패");
      }
      const existingSections = project.sections || [];
      const newSections = [...existingSections, sec];
      const putRes = await fetch("/api/projects/claude-md", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectPath: project.path, sections: newSections }),
      });
      if (!putRes.ok) throw new Error("프로젝트 저장 실패");

      // 2) 글로벌에서 해당 섹션 제거
      const remaining = sections.filter((_, i) => i !== moveIdx);
      const globalRes = await fetch("/api/claude-md", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections: remaining }),
      });
      if (!globalRes.ok) throw new Error("글로벌 저장 실패");

      setSections(remaining);
      setMoveIdx(null);
      toast(`"${sec.title}" 섹션이 ${project.name} 프로젝트로 이동되었습니다.`, "success");
      reload();
    } catch (e) {
      toast("이동 실패: " + e.message, "error");
    }
  };

  useEffect(() => {
    if (data?.sections) setSections(JSON.parse(JSON.stringify(data.sections)));
  }, [data]);

  const toggle = (i) => setOpenIdx(openIdx === i ? null : i);

  // 편집 헬퍼
  const updateTitle = (i, title) => {
    setSections((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], title };
      return next;
    });
  };
  const updateRule = (si, ri, text) => {
    setSections((prev) => {
      const next = [...prev];
      const content = [...next[si].content];
      content[ri] = text;
      next[si] = { ...next[si], content };
      return next;
    });
  };
  const removeRule = (si, ri) => {
    setSections((prev) => {
      const next = [...prev];
      next[si] = { ...next[si], content: next[si].content.filter((_, j) => j !== ri) };
      return next;
    });
  };
  const addRule = (si) => {
    setSections((prev) => {
      const next = [...prev];
      next[si] = { ...next[si], content: [...next[si].content, ""] };
      return next;
    });
  };
  const removeSection = (si) => {
    setSections((prev) => prev.filter((_, j) => j !== si));
    setEditIdx(null);
    setOpenIdx(null);
  };
  const addSection = () => {
    setSections((prev) => [...prev, { title: "새 섹션", content: [""] }]);
    setOpenIdx(sections.length);
    setEditIdx(sections.length);
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(API + "/api/claude-md", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections }),
      });
      if (!res.ok) throw new Error(res.statusText);
      toast("지침이 저장되었습니다.", "success");
      setEditIdx(null);
      reload();
    } catch (e) {
      toast("저장 실패: " + e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const resetGlobal = async () => {
    try {
      const res = await fetch("/api/claude-md", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw: "" }),
      });
      if (!res.ok) throw new Error(res.statusText);
      setSections([]);
      setShowResetConfirm(false);
      toast("글로벌 지침이 초기화되었습니다.", "success");
      reload();
    } catch (e) {
      toast("초기화 실패: " + e.message, "error");
    }
  };

  if (!data) return <Loader />;

  return (
    <div>
      {/* 서브탭 */}
      <div style={{ display: "flex", gap: 4, marginBottom: 20, background: "#18181b", borderRadius: 8, padding: 3, width: "fit-content" }}>
        <button
          style={S.navBtn(subTab === "global")}
          onClick={() => setSubTab("global")}
        >
          글로벌 지침
        </button>
        <button
          style={S.navBtn(subTab === "projects")}
          onClick={() => setSubTab("projects")}
        >
          프로젝트 지침
        </button>
      </div>

      {subTab === "global" ? (
        /* 글로벌 지침 (기존 UI) */
        <div>
          <div style={{
            display: "flex", alignItems: "center", gap: 10,
            padding: "10px 16px", borderRadius: 10,
            background: "#a78bfa11", border: "1px solid #a78bfa33",
            marginBottom: 16, fontSize: 13,
          }}>
            <span style={{ fontSize: 18 }}>🌐</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, color: "#a78bfa" }}>글로벌 적용</div>
              <div style={{ fontSize: 11, color: "#71717a", marginTop: 2 }}>
                경로: <code style={{ color: "#a1a1aa" }}>~/.claude/CLAUDE.md</code> — 모든 프로젝트에 자동 적용
              </div>
            </div>
            <button style={S.btnFolder} onClick={() => openFolder("~/.claude")}>
              📂 폴더 열기
            </button>
          </div>
          <div style={{ ...S.spaceBetween, marginBottom: 16 }}>
            <div style={S.cardTitle}>CLAUDE.md 지침</div>
            <div style={S.row}>
              <button style={S.btnSecondary} onClick={addSection}>+ 새 섹션</button>
              <button style={S.btnPrimary} onClick={save} disabled={saving}>
                {saving ? "저장 중..." : "전체 저장"}
              </button>
              <button style={S.btnDanger} onClick={() => setShowResetConfirm(true)}>
                전체 초기화
              </button>
            </div>
          </div>

          {sections.map((sec, si) => {
            const isOpen = openIdx === si;
            const isEdit = editIdx === si;
            return (
              <div key={si} style={{ ...S.card, padding: 0, overflow: "hidden" }}>
                <div style={S.sectionHeader(isOpen)} onClick={() => toggle(si)}>
                  <div style={S.row}>
                    <span style={{ fontSize: 12, color: "#71717a", marginRight: 6 }}>
                      {isOpen ? "▼" : "▶"}
                    </span>
                    {isEdit ? (
                      <input
                        style={S.editTitleInput}
                        value={sec.title}
                        onChange={(e) => updateTitle(si, e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <span style={S.sectionTitle}>{sec.title}</span>
                    )}
                    <span style={S.badge()}>{sec.content?.length ?? 0}개 규칙</span>
                  </div>
                  <div style={S.row} onClick={(e) => e.stopPropagation()}>
                    <button
                      style={{ ...S.btnFolder, fontSize: 11 }}
                      onClick={() => openMoveModal(si)}
                      title="이 섹션을 프로젝트 지침으로 이동"
                    >
                      📁 프로젝트로 이동
                    </button>
                    <button
                      style={S.btnSmall}
                      onClick={() => setEditIdx(isEdit ? null : si)}
                    >
                      {isEdit ? "편집 종료" : "편집"}
                    </button>
                    {isEdit && (
                      <button style={S.btnDanger} onClick={() => removeSection(si)}>
                        섹션 삭제
                      </button>
                    )}
                  </div>
                </div>

                {isOpen && (
                  <div style={S.sectionBody}>
                    {(sec.content || []).map((rule, ri) =>
                      isEdit ? (
                        <div key={ri} style={{ ...S.row, marginBottom: 8, alignItems: "flex-start" }}>
                          <textarea
                            style={{ ...S.editTextarea, flex: 1 }}
                            value={rule}
                            onChange={(e) => updateRule(si, ri, e.target.value)}
                            rows={2}
                          />
                          <button style={S.btnDanger} onClick={() => removeRule(si, ri)} title="규칙 삭제">
                            ✕
                          </button>
                        </div>
                      ) : (
                        <div key={ri} style={S.ruleItem}>{rule}</div>
                      )
                    )}
                    {isEdit && (
                      <button style={{ ...S.btnSecondary, marginTop: 8 }} onClick={() => addRule(si)}>
                        + 규칙 추가
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* 추가 파일 (plan, handoff, brand-voice) */}
          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>📄 추가 파일</div>
            {EXTRA_FILES.map(f => (
              <ExtraFileEditor key={f.name} fileInfo={f} project={null} toast={toast} />
            ))}
          </div>

          {/* 프로젝트 지침 이동 버튼 */}
          <div style={{
            marginTop: 20, padding: 16, borderRadius: 12,
            background: "#a78bfa08", border: "1px dashed #a78bfa33",
            display: "flex", justifyContent: "space-between", alignItems: "center",
          }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>프로젝트별 지침 관리</div>
              <div style={{ fontSize: 12, color: "#71717a", marginTop: 4 }}>
                각 프로젝트의 개별 CLAUDE.md를 편집하거나 새로 만들 수 있습니다
              </div>
            </div>
            <button style={S.btnPrimary} onClick={() => setSubTab("projects")}>
              프로젝트 지침 보기 →
            </button>
          </div>

          {/* 프로젝트 선택 모달 */}
          {moveIdx !== null && (
            <div style={S.modalOverlay}>
              <div style={{ ...S.modalBox, maxWidth: 520 }}>
                <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>
                  섹션 이동: "{sections[moveIdx]?.title}"
                </div>
                <div style={{ fontSize: 12, color: "#71717a", marginBottom: 16 }}>
                  이 섹션을 글로벌 지침에서 제거하고 선택한 프로젝트 지침에 추가합니다
                </div>
                {moveLoading ? (
                  <div style={{ textAlign: "center", padding: 20, color: "#71717a" }}>프로젝트 목록 로딩 중...</div>
                ) : (
                  <div style={{ maxHeight: 320, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
                    {moveProjects.map((p) => (
                      <button
                        key={p.path}
                        style={{
                          display: "flex", justifyContent: "space-between", alignItems: "center",
                          padding: "10px 14px", borderRadius: 8,
                          background: "#09090b", border: "1px solid #27272a",
                          color: "#e2e8f0", fontSize: 13, cursor: "pointer",
                          textAlign: "left", fontFamily: "inherit",
                          transition: "border-color .15s",
                        }}
                        onClick={() => moveToProject(p)}
                        onMouseOver={(e) => e.currentTarget.style.borderColor = "#a78bfa"}
                        onMouseOut={(e) => e.currentTarget.style.borderColor = "#27272a"}
                      >
                        <div>
                          <div style={{ fontWeight: 600 }}>{p.name}</div>
                          <div style={{ fontSize: 11, color: "#52525b", marginTop: 2 }}>{p.category}</div>
                        </div>
                        <span style={S.badge(
                          p.hasClaudeMd ? "#16a34a33" : "#fbbf2433",
                          p.hasClaudeMd ? "#4ade80" : "#fbbf24"
                        )}>
                          {p.hasClaudeMd ? "기존 지침에 추가" : "새 지침 생성"}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <div style={{ ...S.modalButtons, marginTop: 16 }}>
                  <button style={S.modalCancel} onClick={() => setMoveIdx(null)}>취소</button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* 프로젝트 지침 */
        <ProjectDirectivesContent toast={toast} />
      )}

      {/* 글로벌 초기화 확인 모달 */}
      <ConfirmModal
        show={showResetConfirm}
        message="글로벌 CLAUDE.md의 모든 지침을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다."
        onConfirm={resetGlobal}
        onCancel={() => setShowResetConfirm(false)}
      />
    </div>
  );
}

/* ──────────────────── 스킬 패널 ──────────────────────────────── */
function SkillsPanel({ data, reload }) {
  const [expandedId, setExpandedId] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  // 프로젝트 스킬
  const [projects, setProjects] = useState([]);
  const [projectSkills, setProjectSkills] = useState([]);
  const [projectSkillsLoaded, setProjectSkillsLoaded] = useState(false);
  // 새 스킬 생성
  const [showCreate, setShowCreate] = useState(false);
  const [createScope, setCreateScope] = useState("global");
  const [createName, setCreateName] = useState("");
  const [createContent, setCreateContent] = useState("");
  // 복사
  const [showCopy, setShowCopy] = useState(null);
  const [copyTarget, setCopyTarget] = useState("");

  // 프로젝트 목록 + 프로젝트별 스킬 로드
  const loadProjectSkills = useCallback(() => {
    fetch("/api/projects").then(r => r.json()).then(pData => {
      const projs = pData.projects || [];
      setProjects(projs);
      Promise.all(projs.map(p =>
        fetch(`/api/projects/settings?project=${encodeURIComponent(p.path)}`)
          .then(r => r.json())
          .catch(() => ({ skills: [] }))
      )).then(results => {
        const pSkills = [];
        results.forEach((r, i) => {
          (r.skills || []).forEach(skillName => {
            pSkills.push({
              id: `proj-${projs[i].name}-${skillName}`,
              name: skillName,
              description: '',
              path: `${projs[i].path}/.claude/skills/${skillName}/SKILL.md`,
              source: 'project',
              content: null,
              projectName: projs[i].name,
              projectPath: projs[i].path,
            });
          });
        });
        setProjectSkills(pSkills);
        setProjectSkillsLoaded(true);
      });
    }).catch(() => { setProjectSkillsLoaded(true); });
  }, []);

  useEffect(() => { loadProjectSkills(); }, [loadProjectSkills]);

  const globalSkills = Array.isArray(data) ? data.filter(s => s.source === "user") : [];
  const pluginSkills = Array.isArray(data) ? data.filter(s => s.source === "plugin") : [];
  const totalCount = globalSkills.length + projectSkills.length + pluginSkills.length;

  // 삭제
  const deleteSkill = async (skillPath) => {
    try {
      const res = await fetch("/api/skills", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skillPath }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || res.statusText); }
      setDeleteConfirm(null);
      if (reload) reload();
      loadProjectSkills();
    } catch (e) {
      alert("삭제 실패: " + e.message);
    }
  };

  // 새 스킬 생성
  const createSkill = async () => {
    if (!createName.trim()) return;
    const content = createContent.trim() || `---\nname: ${createName}\ndescription: ${createName} 스킬\n---\n\n# ${createName}\n\n[여기에 스킬 내용을 작성하세요]`;
    try {
      const project = createScope === "global" ? "global" : createScope;
      const res = await fetch("/api/projects/add-skill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project, name: createName, content }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setShowCreate(false);
      setCreateName("");
      setCreateContent("");
      setCreateScope("global");
      if (reload) reload();
      loadProjectSkills();
    } catch (e) { alert("생성 실패: " + e.message); }
  };

  // 복사
  const copySkill = async () => {
    if (!showCopy || !copyTarget) return;
    try {
      const content = showCopy.content
        ? `---\nname: ${showCopy.name}\ndescription: ${showCopy.description || ''}\n---\n\n${showCopy.content}`
        : `---\nname: ${showCopy.name}\ndescription: ${showCopy.description || ''}\n---\n\n# ${showCopy.name}`;
      const project = copyTarget === "global" ? "global" : copyTarget;
      const res = await fetch("/api/projects/add-skill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project, name: showCopy.name || showCopy.id, content }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setShowCopy(null);
      setCopyTarget("");
      if (reload) reload();
      loadProjectSkills();
    } catch (e) { alert("복사 실패: " + e.message); }
  };

  // 스킬 카드 렌더
  const renderSkill = (s, canDelete, canCopy) => {
    const koName = SKILL_NAME_KO[s.id] || SKILL_NAME_KO[s.name] || s.name;
    const koDesc = SKILL_DESC_KO[s.id] || SKILL_DESC_KO[s.name] || s.description;
    const uniqueKey = s.id + (s.path || '');
    const expanded = expandedId === uniqueKey;
    return (
      <div key={uniqueKey}
        style={{
          ...S.skillCard,
          borderColor: expanded ? "#a78bfa" : "#27272a",
          cursor: "pointer",
        }}
        onClick={() => setExpandedId(expanded ? null : uniqueKey)}
      >
        <div style={S.spaceBetween}>
          <div>
            <div style={S.row}>
              <span style={S.skillName}>{koName}</span>
              {(SKILL_NAME_KO[s.id] || SKILL_NAME_KO[s.name]) && (
                <span style={{ fontSize: 11, color: "#52525b", marginLeft: 6 }}>{s.name}</span>
              )}
            </div>
            {koDesc && <div style={S.skillDesc}>{koDesc}</div>}
          </div>
          <span style={{ color: "#71717a", fontSize: 16 }}>{expanded ? "▲" : "▼"}</span>
        </div>
        {s.path && <div style={{ ...S.skillPath, marginTop: 4 }}>{s.path.replace(/^\/Users\/[^/]+\//, "~/")}</div>}
        {s.projectName && (
          <span style={{ ...S.badge("#fbbf2422", "#fbbf24"), marginTop: 4, display: "inline-block" }}>
            {s.projectName}
          </span>
        )}
        {expanded && (
          <div style={{ marginTop: 10 }}>
            {s.content && (
              <pre style={S.skillContent}>{s.content.slice(0, 800)}{s.content.length > 800 ? "\n..." : ""}</pre>
            )}
            <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
              {s.path && (
                <button style={S.btnFolder} onClick={(e) => { e.stopPropagation(); openFolder(s.path.replace(/\/[^/]+$/, '')); }}>
                  📂
                </button>
              )}
              {canCopy && (
                <button style={S.btnSmall} onClick={(e) => { e.stopPropagation(); setShowCopy(s); setCopyTarget(""); }}>
                  복사
                </button>
              )}
              {canDelete && (
                <button style={S.btnDanger} onClick={(e) => { e.stopPropagation(); setDeleteConfirm(s.path); }}>
                  삭제
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (!data) return <Loader />;

  return (
    <div>
      <div style={S.spaceBetween}>
        <div style={S.cardTitle}>스킬 ({totalCount})</div>
        <button style={S.btnPrimary} onClick={() => setShowCreate(true)}>+ 새 스킬</button>
      </div>
      <div style={{ fontSize: 12, color: "#71717a", marginBottom: 16 }}>
        글로벌 {globalSkills.length} · 프로젝트 {projectSkills.length} · 플러그인 {pluginSkills.length}
      </div>

      {/* 글로벌 스킬 */}
      {globalSkills.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#a78bfa", marginBottom: 8 }}>글로벌 스킬</div>
          {globalSkills.map(s => renderSkill(s, true, true))}
        </div>
      )}

      {/* 프로젝트 스킬 */}
      {projectSkills.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#fbbf24", marginBottom: 8 }}>프로젝트 스킬</div>
          {projectSkills.map(s => renderSkill(s, false, true))}
        </div>
      )}

      {/* 플러그인 스킬 */}
      {pluginSkills.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#60a5fa", marginBottom: 8 }}>플러그인 스킬</div>
          {pluginSkills.map(s => renderSkill(s, false, true))}
        </div>
      )}

      {totalCount === 0 && (
        <div style={S.card}>
          <div style={{ color: "#71717a", textAlign: "center", padding: 40 }}>
            등록된 스킬이 없습니다. 위의 "+ 새 스킬" 버튼으로 생성할 수 있습니다.
          </div>
        </div>
      )}

      {/* 삭제 확인 */}
      {deleteConfirm && (
        <ConfirmModal
          show={true}
          message="이 스킬을 삭제하시겠습니까? 스킬 디렉토리 전체가 삭제되며, 이 작업은 되돌릴 수 없습니다."
          onConfirm={() => deleteSkill(deleteConfirm)}
          onCancel={() => setDeleteConfirm(null)}
        />
      )}

      {/* 새 스킬 생성 모달 */}
      {showCreate && (
        <div style={S.modalOverlay} onClick={() => setShowCreate(false)}>
          <div style={{ ...S.modalBox, maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>새 스킬 생성</div>

            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11, color: "#71717a", marginBottom: 4 }}>스킬 이름</div>
              <input style={{ ...S.editTitleInput, fontSize: 13 }} value={createName}
                onChange={e => setCreateName(e.target.value)} placeholder="my-skill" />
            </div>

            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11, color: "#71717a", marginBottom: 4 }}>적용 범위</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                <button style={{
                  ...S.btnSecondary, fontSize: 10, padding: "4px 12px",
                  ...(createScope === "global" ? { borderColor: "#a78bfa", color: "#a78bfa" } : {}),
                }} onClick={() => setCreateScope("global")}>글로벌</button>
                {projects.map(p => (
                  <button key={p.path} style={{
                    ...S.btnSecondary, fontSize: 10, padding: "4px 12px",
                    ...(createScope === p.path ? { borderColor: "#fbbf24", color: "#fbbf24" } : {}),
                  }} onClick={() => setCreateScope(p.path)}>{p.name}</button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11, color: "#71717a", marginBottom: 4 }}>내용 (비워두면 기본 템플릿)</div>
              <textarea style={{
                width: "100%", minHeight: 120, padding: 10, borderRadius: 8,
                background: "#09090b", color: "#d4d4d8", border: "1px solid #3f3f46",
                fontFamily: "'JetBrains Mono', monospace", fontSize: 11,
                resize: "vertical", outline: "none", boxSizing: "border-box",
              }} value={createContent} onChange={e => setCreateContent(e.target.value)}
                placeholder={"---\nname: my-skill\ndescription: 스킬 설명\n---\n\n# 스킬 내용"} spellCheck={false} />
            </div>

            <div style={S.modalButtons}>
              <button style={S.modalCancel} onClick={() => setShowCreate(false)}>취소</button>
              <button style={S.modalConfirm} onClick={createSkill} disabled={!createName.trim()}>생성</button>
            </div>
          </div>
        </div>
      )}

      {/* 복사 모달 */}
      {showCopy && (
        <div style={S.modalOverlay} onClick={() => setShowCopy(null)}>
          <div style={{ ...S.modalBox, maxWidth: 400 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>스킬 복사</div>
            <div style={{ fontSize: 12, color: "#71717a", marginBottom: 12 }}>
              "{SKILL_NAME_KO[showCopy.name] || showCopy.name}" 복사 대상을 선택하세요.
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 200, overflowY: "auto" }}>
              <button style={{
                ...S.btnSecondary, textAlign: "left", fontSize: 11,
                ...(copyTarget === "global" ? { borderColor: "#a78bfa", color: "#a78bfa" } : {}),
              }} onClick={() => setCopyTarget("global")}>글로벌 (~/.claude/skills/)</button>
              {projects.map(p => (
                <button key={p.path} style={{
                  ...S.btnSecondary, textAlign: "left", fontSize: 11,
                  ...(copyTarget === p.path ? { borderColor: "#fbbf24", color: "#fbbf24" } : {}),
                }} onClick={() => setCopyTarget(p.path)}>{p.name}</button>
              ))}
            </div>
            <div style={{ ...S.modalButtons, marginTop: 12 }}>
              <button style={S.modalCancel} onClick={() => setShowCopy(null)}>취소</button>
              <button style={S.modalConfirm} onClick={copySkill} disabled={!copyTarget}>복사</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ──────────────────── 커넥터 패널 ────────────────────────────── */
function ConnectorsPanel({ data }) {
  if (!data) return <Loader />;

  // API가 { platform, local } 객체 또는 flat 배열을 반환할 수 있음
  let platform, local;
  if (Array.isArray(data)) {
    // flat 배열 → type 필드로 분류 (mcp → local, 나머지 → platform)
    platform = data.filter((c) => c.type !== "mcp");
    local = data.filter((c) => c.type === "mcp");
  } else {
    platform = data.platform ?? [];
    local = data.local ?? [];
  }

  const renderConnector = (c, i) => {
    const key = (c.name || c.id || "").toLowerCase();
    const meta = CONNECTOR_META[key] || {};
    const icon = c.icon || meta.icon || "🔗";
    const color = c.color || meta.color || "#27272a";
    const tools = c.tools || [];
    const command = c.command || (c.config && c.config.command) || null;
    const configArgs = c.config && c.config.args ? c.config.args.join(" ") : null;
    return (
      <div key={i} style={S.connectorCard(color + "66")}>
        <div style={S.connectorIcon(color + "33")}>{icon}</div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={S.spaceBetween}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{c.name || c.id || key}</div>
            <div style={S.row}>
              {tools.length > 0 && (
                <span style={S.badge("#3b82f622", "#60a5fa")}>{tools.length}개 도구</span>
              )}
              {c.status && (
                <span style={S.badge(
                  c.status === "connected" ? "#16a34a33" : "#71717a33",
                  c.status === "connected" ? "#4ade80" : "#a1a1aa"
                )}>
                  {c.status === "connected" ? "연결됨" : c.status}
                </span>
              )}
            </div>
          </div>
          {command && (
            <div style={{ fontSize: 11, color: "#71717a", marginTop: 4, fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis" }}>
              {command}{configArgs ? " " + configArgs : ""}
            </div>
          )}
          {tools.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 8 }}>
              {tools.map((t) => (
                <span key={t} title={t} style={{
                  fontSize: 10, padding: "2px 8px", borderRadius: 4,
                  background: "#27272a", color: "#a1a1aa",
                  fontFamily: "'JetBrains Mono', monospace",
                }}>
                  {CONNECTOR_TOOL_KO[t] || t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div>
      {platform.length > 0 && (
        <>
          <div style={{ ...S.cardTitle, marginBottom: 12 }}>
            플랫폼 커넥터 ({platform.length})
          </div>
          <div style={{ ...S.connectorGrid, marginBottom: 24 }}>
            {platform.map(renderConnector)}
          </div>
        </>
      )}

      {local.length > 0 && (
        <>
          <div style={{ ...S.cardTitle, marginBottom: 12 }}>
            로컬 커넥터 ({local.length})
          </div>
          <div style={S.connectorGrid}>
            {local.map(renderConnector)}
          </div>
        </>
      )}

      {platform.length === 0 && local.length === 0 && (
        <div style={S.card}>
          <div style={{ color: "#71717a", textAlign: "center", padding: 40 }}>
            등록된 커넥터가 없습니다.
          </div>
        </div>
      )}
    </div>
  );
}

/* ──────────────────── Hooks 패널 ─────────────────────────────── */

const HOOK_EVENT_INFO = {
  SessionStart: {
    icon: "\u{1F680}", color: "#4ade80",
    title: "세션 시작",
    desc: "Claude 세션이 시작될 때 실행. brand-voice.md 등 추가 파일을 자동 주입하는 데 사용",
    flow: ["세션 시작", "스크립트 실행", "컨텍스트 주입"],
  },
  PermissionRequest: {
    icon: "\u{1F510}", color: "#fbbf24",
    title: "승인 요청",
    desc: "사용자 승인이 필요한 작업 발생 시 실행. 텔레그램/macOS 알림 전송에 사용",
    flow: ["승인 필요", "알림 전송", "사용자 확인"],
  },
  Notification: {
    icon: "\u{1F514}", color: "#f472b6",
    title: "알림 발생",
    desc: "Claude가 알림을 보낼 때 실행. 외부 알림 채널로 전달하는 데 사용",
    flow: ["알림 생성", "외부 전송", "사용자 수신"],
  },
  UserPromptSubmit: {
    icon: "\u{1F4AC}", color: "#a78bfa",
    title: "프롬프트 입력",
    desc: "사용자가 프롬프트를 입력할 때마다 실행. plan.md 자동 갱신에 사용",
    flow: ["프롬프트 입력", "에이전트 분석", "plan.md 갱신"],
  },
  PreToolUse: {
    icon: "\u{1F6E1}\uFE0F", color: "#ef4444",
    title: "도구 실행 전",
    desc: "도구를 실행하기 전에 검사. 위험한 명령어를 차단하는 안전장치",
    flow: ["도구 호출", "안전 검사", "허용/차단"],
  },
  PostToolUse: {
    icon: "\u2705", color: "#34d399",
    title: "도구 실행 후",
    desc: "도구 실행이 성공한 후 실행. 포매팅, 테스트 자동 실행 등에 사용",
    flow: ["도구 완료", "후처리 실행", "결과 반영"],
  },
  Stop: {
    icon: "\u{1F3C1}", color: "#60a5fa",
    title: "세션 종료",
    desc: "Claude가 작업을 멈출 때 실행. 프로젝트 동기화, 완료 알림에 사용",
    flow: ["작업 완료", "동기화/알림", "세션 종료"],
  },
  PreCompact: {
    icon: "\u{1F4E6}", color: "#94a3b8",
    title: "컴팩트 전",
    desc: "대화 컨텍스트가 압축되기 전 실행. 중요 정보 보존에 사용",
    flow: ["컨텍스트 초과", "보존 처리", "압축 진행"],
  },
  PostCompact: {
    icon: "\u{1F4CB}", color: "#94a3b8",
    title: "컴팩트 후",
    desc: "대화 컨텍스트 압축 후 실행. 요약 저장 등에 사용",
    flow: ["압축 완료", "요약 저장", "계속 진행"],
  },
  PostToolUseFailure: {
    icon: "❌", color: "#f87171",
    title: "도구 실행 실패 시",
    desc: "도구 실행이 실패했을 때 실행. 오류 로그 기록, 슬랙 알림 전송 등에 사용",
    flow: ["도구 실패", "오류 기록", "알림 전송"],
  },
  SessionEnd: {
    icon: "\u{1F6AA}", color: "#94a3b8",
    title: "세션 완전 종료 시",
    desc: "Claude 세션이 완전히 종료될 때 실행. 작업 내역 저장, 정리 스크립트 실행에 사용",
    flow: ["세션 종료", "정리 실행", "상태 저장"],
  },
};

function HooksPanel({ data }) {
  if (!data) return <Loader />;
  const hooks = data.hooks || [];
  const permissions = data.permissions || {};
  const allowList = permissions.allow || [];
  const denyList = permissions.deny || [];
  const [allDisabled, setAllDisabled] = useState(data.disableAllHooks || false);
  const [removing, setRemoving] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(null);

  // 이벤트별로 그룹핑
  const grouped = {};
  hooks.forEach(h => {
    if (!grouped[h.event]) grouped[h.event] = [];
    grouped[h.event].push(h);
  });

  const toggleAll = async () => {
    const newState = !allDisabled;
    try {
      await fetch("/api/hooks/toggle-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disabled: newState }),
      });
      setAllDisabled(newState);
    } catch {}
  };

  const removeHook = async (event, index) => {
    setRemoving(`${event}-${index}`);
    try {
      await fetch("/api/hooks/remove", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event, index }),
      });
      setConfirmRemove(null);
      window.location.reload();
    } catch {}
    setRemoving(null);
  };

  return (
    <div>
      {/* 헤더 + 전체 토글 */}
      <div style={S.spaceBetween}>
        <div>
          <div style={S.cardTitle}>훅 관리</div>
          <div style={{ fontSize: 13, color: "#71717a", marginTop: 2 }}>
            Claude가 특정 이벤트 발생 시 자동으로 실행하는 동작을 관리합니다
          </div>
        </div>
        <button
          style={{
            padding: "6px 16px", borderRadius: 8, cursor: "pointer",
            border: `2px solid ${allDisabled ? "#ef444466" : "#4ade8066"}`,
            background: allDisabled ? "#ef444415" : "#4ade8015",
            color: allDisabled ? "#f87171" : "#4ade80",
            fontSize: 13, fontWeight: 700,
          }}
          onClick={toggleAll}
        >
          {allDisabled ? "\u{1F534} 전체 비활성" : "\u{1F7E2} 전체 활성"}
        </button>
      </div>

      {allDisabled && (
        <div style={{
          marginTop: 12, padding: "10px 16px", borderRadius: 8,
          background: "#ef444415", border: "1px solid #ef444433",
          color: "#f87171", fontSize: 12,
        }}>
          {"\u26A0\uFE0F"} 모든 훅이 비활성화되어 있습니다. 알림, 안전 검사, plan.md 갱신 등이 작동하지 않습니다.
        </div>
      )}

      {/* 이벤트별 훅 카드 */}
      <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 10 }}>
        {Object.entries(grouped).map(([event, hookList]) => {
          const info = HOOK_EVENT_INFO[event] || { icon: "\u2699\uFE0F", color: "#94a3b8", title: event, desc: "", flow: [] };
          return (
            <div key={event} style={{
              background: "#18181b", border: `1px solid ${info.color}33`,
              borderRadius: 12, overflow: "hidden",
              opacity: allDisabled ? 0.5 : 1,
            }}>
              {/* 이벤트 헤더 */}
              <div style={{
                padding: "12px 16px",
                borderBottom: `1px solid ${info.color}22`,
                display: "flex", alignItems: "center", gap: 10,
              }}>
                <span style={{ fontSize: 22 }}>{info.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: info.color }}>{info.title}</div>
                  <div style={{ fontSize: 11, color: "#71717a", marginTop: 2 }}>{info.desc}</div>
                </div>
                <span style={{
                  padding: "2px 10px", borderRadius: 10,
                  background: info.color + "22", color: info.color,
                  fontSize: 11, fontWeight: 600,
                }}>{hookList.length}개</span>
              </div>

              {/* 플로우 다이어그램 */}
              {info.flow.length > 0 && (
                <div style={{
                  padding: "8px 16px", display: "flex", alignItems: "center", gap: 0,
                  background: "#111118",
                }}>
                  {info.flow.map((step, i) => (
                    <React.Fragment key={i}>
                      <div style={{
                        padding: "4px 10px", borderRadius: 6,
                        background: i === info.flow.length - 1 ? info.color + "22" : "#1e1e28",
                        border: `1px solid ${i === info.flow.length - 1 ? info.color + "44" : "#27272a"}`,
                        fontSize: 10, fontWeight: 600,
                        color: i === info.flow.length - 1 ? info.color : "#a1a1aa",
                      }}>{step}</div>
                      {i < info.flow.length - 1 && (
                        <span style={{ padding: "0 4px", color: "#3f3f46", fontSize: 12 }}>{"\u2192"}</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}

              {/* 개별 훅 목록 */}
              <div style={{ padding: "8px 12px" }}>
                {hookList.map((h, hi) => (
                  <div key={hi} style={{
                    padding: "8px 12px", borderRadius: 8, marginBottom: 4,
                    background: "#09090b", border: "1px solid #27272a",
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{
                          padding: "1px 8px", borderRadius: 4,
                          background: "#3b82f622", color: "#60a5fa",
                          fontSize: 9, fontWeight: 600,
                        }}>{h.type}</span>
                        {h.matcher && h.matcher !== "(전체)" && (
                          <span style={{
                            padding: "1px 8px", borderRadius: 4,
                            background: "#fbbf2422", color: "#fbbf24",
                            fontSize: 9, fontWeight: 600,
                          }}>매처: {h.matcher}</span>
                        )}
                        {h.timeout && (
                          <span style={{ fontSize: 9, color: "#52525b" }}>{h.timeout}초</span>
                        )}
                      </div>
                      <button
                        style={{
                          padding: "2px 8px", borderRadius: 4,
                          border: "1px solid #ef444444", background: "transparent",
                          color: "#f87171", fontSize: 10, cursor: "pointer",
                        }}
                        onClick={() => setConfirmRemove({ event, index: hi, label: `${info.title} \u2014 ${h.type}` })}
                      >
                        삭제
                      </button>
                    </div>
                    {h.description && (
                      <div style={{ marginTop: 5, fontSize: 10, color: "#71717a", lineHeight: 1.5 }}>
                        {h.description}
                      </div>
                    )}
                    <pre style={{
                      marginTop: 6, padding: 8, borderRadius: 6,
                      background: "#0a0a0f", fontSize: 10, lineHeight: 1.4,
                      color: h.type === "agent" ? "#a78bfa" : "#a3e635",
                      fontFamily: "'JetBrains Mono', monospace",
                      whiteSpace: "pre-wrap", maxHeight: 80, overflowY: "auto",
                    }}>
                      {h.type === "agent" ? h.prompt || h.command : h.command}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* 훅 없을 때 */}
      {Object.keys(grouped).length === 0 && (
        <div style={{ textAlign: "center", padding: 40, color: "#52525b" }}>
          설정된 훅이 없습니다
        </div>
      )}

      {/* 권한 섹션 */}
      <div style={{ ...S.cardTitle, marginTop: 28, marginBottom: 12 }}>권한 설정</div>
      <div style={{ fontSize: 13, color: "#71717a", marginBottom: 12 }}>
        settings.json + settings.local.json의 병합된 권한 규칙
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div style={S.card}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#4ade80", marginBottom: 10 }}>
            {"\u2705"} 허용 ({allowList.length})
          </div>
          {allowList.map((item, i) => (
            <div key={i} style={{
              fontSize: 11, padding: "4px 10px", borderRadius: 6,
              background: "#16a34a11", border: "1px solid #16a34a22",
              marginBottom: 4, color: "#4ade80",
              fontFamily: "'JetBrains Mono', monospace",
            }}>{item}</div>
          ))}
        </div>
        <div style={S.card}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#f87171", marginBottom: 10 }}>
            {"\u{1F6AB}"} 거부 ({denyList.length})
          </div>
          {denyList.length === 0 ? (
            <div style={{ fontSize: 12, color: "#52525b" }}>거부 규칙 없음</div>
          ) : (
            denyList.map((item, i) => (
              <div key={i} style={{
                fontSize: 11, padding: "4px 10px", borderRadius: 6,
                background: "#ef444411", border: "1px solid #ef444422",
                marginBottom: 4, color: "#f87171",
                fontFamily: "'JetBrains Mono', monospace",
              }}>{item}</div>
            ))
          )}
        </div>
      </div>

      {/* 삭제 확인 모달 */}
      {confirmRemove && (
        <ConfirmModal
          show={true}
          message={`"${confirmRemove.label}" 훅을 삭제하시겠습니까?\n\n삭제 전 settings.json이 자동 백업됩니다.`}
          onConfirm={() => removeHook(confirmRemove.event, confirmRemove.index)}
          onCancel={() => setConfirmRemove(null)}
        />
      )}
    </div>
  );
}

/* ──────────────────── 에이전트 패널 ─────────────────────────── */
function AgentsPanel({ data, reload }) {
  const [expandedId, setExpandedId] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [editingAgent, setEditingAgent] = useState(null);
  const [editContent, setEditContent] = useState("");
  const [saving, setSaving] = useState(false);

  const startEdit = (agent) => {
    setEditingAgent(agent.path);
    setEditContent(agent.raw || "");
  };

  const cancelEdit = () => {
    setEditingAgent(null);
    setEditContent("");
  };

  const saveAgent = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/agents", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentPath: editingAgent, content: editContent }),
      });
      if (!res.ok) throw new Error((await res.json()).error || res.statusText);
      setEditingAgent(null);
      if (reload) reload();
    } catch (e) {
      alert("저장 실패: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteAgent = async (agentPath) => {
    try {
      const res = await fetch("/api/agents", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentPath }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || res.statusText); }
      setDeleteConfirm(null);
      if (reload) reload();
    } catch (e) {
      alert("삭제 실패: " + e.message);
    }
  };

  if (!data) return <Loader />;
  const agents = data.agents || [];

  // 모델별 색상
  const modelColors = {
    opus: { bg: "#a78bfa22", fg: "#a78bfa" },
    sonnet: { bg: "#3b82f622", fg: "#60a5fa" },
    haiku: { bg: "#10b98122", fg: "#34d399" },
  };

  return (
    <div>
      <div style={{ ...S.cardTitle, marginBottom: 4 }}>에이전트 ({agents.length})</div>
      <div style={{ fontSize: 13, color: "#71717a", marginBottom: 8 }}>
        특정 작업에 특화된 서브에이전트 목록입니다. Claude가 작업 유형에 따라 자동으로 호출합니다.
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 16, fontSize: 12, color: "#71717a" }}>
        <span>🌐 글로벌: {agents.filter(a => a.scope === "global").length}</span>
        <span>📁 프로젝트: {agents.filter(a => a.scope === "project").length}</span>
        <span>🔌 플러그인: {agents.filter(a => a.scope === "plugin").length}</span>
      </div>

      {agents.length === 0 ? (
        <div style={S.card}>
          <div style={{ color: "#71717a", textAlign: "center", padding: 40 }}>
            등록된 에이전트가 없습니다
          </div>
        </div>
      ) : (
        agents.map((a) => {
          const mc = modelColors[a.model] || { bg: "#71717a22", fg: "#a1a1aa" };
          const expanded = expandedId === a.id;
          return (
            <div
              key={a.id}
              style={{
                ...S.skillCard,
                borderColor: expanded ? "#a78bfa" : "#27272a",
                cursor: "pointer",
              }}
              onClick={() => setExpandedId(expanded ? null : a.id)}
            >
              <div style={S.spaceBetween}>
                <div style={{ flex: 1 }}>
                  <div style={S.row}>
                    <span style={{ fontSize: 18 }}>🤖</span>
                    <span style={S.skillName}>{AGENT_NAME_KO[a.name] || a.name}</span>
                    {AGENT_NAME_KO[a.name] && (
                      <span style={{ fontSize: 11, color: "#52525b" }}>{a.name}</span>
                    )}
                    <span style={S.badge(mc.bg, mc.fg)}>{a.model}</span>
                    <span style={S.badge(
                      a.scope === "global" ? "#a78bfa22" : a.scope === "project" ? "#fbbf2422" : "#3b82f622",
                      a.scope === "global" ? "#a78bfa" : a.scope === "project" ? "#fbbf24" : "#60a5fa"
                    )}>
                      {a.scope === "global" ? "🌐 글로벌" : a.scope === "project" ? `📁 ${a.scopeLabel}` : "🔌 플러그인"}
                    </span>
                  </div>
                  <div style={{ ...S.skillDesc, marginTop: 4 }}>{a.description}</div>
                </div>
                <span style={{ color: "#71717a", fontSize: 16 }}>{expanded ? "▲" : "▼"}</span>
              </div>

              {expanded && (
                <div style={{ marginTop: 12 }}>
                  {editingAgent === a.path ? (
                    <div>
                      <div style={{ fontSize: 11, color: "#71717a", marginBottom: 6 }}>
                        에이전트 파일 편집 (YAML frontmatter + 마크다운)
                      </div>
                      <textarea
                        style={{
                          width: "100%", minHeight: 250, padding: 12, borderRadius: 8,
                          background: "#09090b", color: "#a3e635", border: "1px solid #3f3f46",
                          fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                          fontSize: 12, lineHeight: 1.6, resize: "vertical",
                          outline: "none", boxSizing: "border-box", tabSize: 2,
                        }}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        spellCheck={false}
                      />
                      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                        <button style={S.btnPrimary} onClick={(e) => { e.stopPropagation(); saveAgent(); }} disabled={saving}>
                          {saving ? "저장 중..." : "저장"}
                        </button>
                        <button style={S.btnSecondary} onClick={(e) => { e.stopPropagation(); cancelEdit(); }}>취소</button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      {a.tools && a.tools.length > 0 && (
                        <div style={{ marginBottom: 10 }}>
                          <div style={{ fontSize: 11, color: "#71717a", marginBottom: 6 }}>사용 도구</div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                            {a.tools.map((t) => (
                              <span key={t} style={{
                                fontSize: 10, padding: "2px 8px", borderRadius: 4,
                                background: "#27272a", color: "#a1a1aa",
                                fontFamily: "'JetBrains Mono', monospace",
                              }}>
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div style={{ fontSize: 12, color: "#a1a1aa", lineHeight: 1.6, marginBottom: 8 }}>
                        {a.description}
                      </div>

                      <div style={{ ...S.row, marginTop: 6 }}>
                        <span style={{ fontSize: 11, color: "#52525b", fontFamily: "monospace" }}>
                          {a.path.replace(/^\/Users\/[^/]+\//, "~/")}
                        </span>
                        <button style={S.btnFolder} onClick={(e) => { e.stopPropagation(); openFolder(a.path.replace(/\/[^/]+$/, '')); }}>📂</button>
                      </div>

                      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                        {a.scope !== "plugin" && (
                          <button style={S.btnSmall} onClick={(e) => { e.stopPropagation(); startEdit(a); }}>
                            ✏️ 편집
                          </button>
                        )}
                        {a.scope !== "plugin" && (
                          <button style={S.btnDanger} onClick={(e) => { e.stopPropagation(); setDeleteConfirm(a.path); }}>
                            삭제
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
      {deleteConfirm && (
        <ConfirmModal
          show={true}
          message="이 에이전트를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다."
          onConfirm={() => deleteAgent(deleteConfirm)}
          onCancel={() => setDeleteConfirm(null)}
        />
      )}
    </div>
  );
}

/* ──────────────────── 모니터 패널 ──────────────────────────── */
function InnerOffice({ session, agents, onBack }) {
  const ws = session.workspace;
  const projName = ws.split('/').pop() || ws;

  // 프로젝트 에이전트 + 글로벌 에이전트
  const projectAgents = agents.filter(a =>
    a.scope === "project" && a.scopeLabel &&
    (a.scopeLabel === projName || ws.includes(a.scopeLabel))
  );
  const globalAgents = agents.filter(a => a.scope === "global");

  // 내부 사무실에 표시할 에이전트: 프로젝트 전용 + 글로벌 상위 6개
  const displayAgents = [
    ...projectAgents.map(a => ({ ...a, role: "전담" })),
    ...globalAgents.slice(0, 6).map(a => ({ ...a, role: "지원" })),
  ];

  const AVATARS = {
    "architect":"🏛️","build-error-resolver":"🔧","chief-of-staff":"📋","code-reviewer":"🔍",
    "database-reviewer":"🗄️","doc-updater":"📝","e2e-runner":"🏃","go-build-resolver":"🐹",
    "go-reviewer":"🐹","harness-optimizer":"⚙️","loop-operator":"🔄","planner":"📐",
    "python-reviewer":"🐍","refactor-cleaner":"🧹","security-reviewer":"🛡️","tdd-guide":"🧪",
    "pm-po":"📊","backend":"⚡","frontend":"🎨","ui-ux":"✏️","qa-ops":"✅","marketing-copy":"📣",
  };
  const MODEL_COLORS = { opus: "#a78bfa", sonnet: "#60a5fa", haiku: "#34d399" };
  const HAIR_COLORS = ["#2c1810","#4a2c14","#1a1a2e","#8b4513","#2c2c2c","#654321","#8b0000","#4b0082"];

  return (
    <div style={{
      borderRadius: 12, overflow: "hidden",
      border: "2px solid #3f3f46", background: "#1a1410",
    }}>
      {/* 상단 바 — 뒤로가기 + 프로젝트명 */}
      <div style={{
        background: "#1a1a2e", borderBottom: "2px solid #333",
        padding: "8px 16px", display: "flex", alignItems: "center", gap: 12,
      }}>
        <button style={{
          padding: "4px 12px", borderRadius: 4,
          border: "1px solid #4ade80", background: "transparent",
          color: "#4ade80", fontSize: 11, fontWeight: 600,
          fontFamily: "'Courier New', monospace", cursor: "pointer",
        }} onClick={onBack}>
          ← 전체 사무실
        </button>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0", fontFamily: "'Courier New', monospace" }}>
          📁 {projName}
        </div>
        <div style={{ fontSize: 10, color: "#64748b", fontFamily: "'Courier New', monospace" }}>
          전담 {projectAgents.length}명 · 지원 {Math.min(globalAgents.length, 6)}명
        </div>
      </div>

      {/* 내부 사무실 맵 */}
      <div style={{
        position: "relative", minHeight: 450,
        background: "repeating-conic-gradient(#2a1f15 0% 25%, #251c12 0% 50%) 0 0 / 40px 40px",
        padding: 24, overflow: "hidden",
      }}>
        {/* 벽 */}
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, height: 50,
          background: "linear-gradient(180deg, #3d5a80 0%, #4a6f8a 80%, #2a1f15 100%)",
          borderBottom: "3px solid #1a1410",
        }}>
          {/* 프로젝트 이름 액자 */}
          <div style={{
            position: "absolute", left: "50%", transform: "translateX(-50%)", top: 8,
            padding: "4px 16px", background: "#5a4a32", border: "2px solid #8b7355",
            borderRadius: 3, color: "#ffd700", fontSize: 11, fontWeight: 700,
            fontFamily: "'Courier New', monospace", letterSpacing: 1,
          }}>
            {projName}
          </div>
          {/* 화이트보드 */}
          <div style={{
            position: "absolute", right: 20, top: 6, width: 60, height: 34,
            background: "#f5f5f0", border: "2px solid #999", borderRadius: 2,
            padding: 4, overflow: "hidden",
          }}>
            <div style={{ fontSize: 5, color: "#333", lineHeight: 1.3, fontFamily: "monospace" }}>
              ■ TODO{"\n"}□ Sprint{"\n"}□ Review
            </div>
          </div>
        </div>

        {/* 에이전트 책상 배치 */}
        <div style={{
          display: "grid",
          gridTemplateColumns: `repeat(${Math.min(Math.max(displayAgents.length, 2), 4)}, 1fr)`,
          gap: 12, paddingTop: 60,
          maxWidth: 750, margin: "0 auto",
        }}>
          {displayAgents.map((a, i) => {
            const avatar = AVATARS[a.name] || "🤖";
            const mc = MODEL_COLORS[a.model] || "#71717a";
            const koName = AGENT_NAME_KO[a.name] || a.name;
            const isProject = a.role === "전담";
            const isWorking = isProject && session.cpu > 0.5;
            const hairColor = HAIR_COLORS[i % HAIR_COLORS.length];
            const shirtColor = isProject ? mc : "#555";

            return (
              <div key={a.id + a.path} style={{
                display: "flex", flexDirection: "column", alignItems: "center",
                opacity: isWorking ? 1 : 0.7,
              }} title={a.description}>
                {/* 상태 말풍선 */}
                <div style={{
                  background: isWorking ? "#1a3a1a" : "#1e293b",
                  border: `2px solid ${isWorking ? "#4ade80" : isProject ? mc + "66" : "#334155"}`,
                  borderRadius: 4, padding: "2px 6px",
                  fontSize: 8, color: isWorking ? "#4ade80" : isProject ? mc : "#64748b",
                  fontFamily: "'Courier New', monospace", fontWeight: 700,
                  marginBottom: 4, position: "relative", whiteSpace: "nowrap",
                }}>
                  {isWorking ? "🔥 작업 중" : isProject ? `${avatar} 대기` : "💤 휴식"}
                  <div style={{
                    position: "absolute", bottom: -4, left: "50%", marginLeft: -3,
                    width: 0, height: 0,
                    borderLeft: "3px solid transparent", borderRight: "3px solid transparent",
                    borderTop: `4px solid ${isWorking ? "#4ade80" : isProject ? mc + "66" : "#334155"}`,
                  }} />
                </div>

                {/* 모니터 */}
                <div style={{
                  width: 32, height: 24, background: isWorking ? "#1a1a2e" : "#111",
                  border: `2px solid ${isWorking ? "#555" : "#333"}`, borderRadius: "2px 2px 0 0",
                  display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2,
                }}>
                  <div style={{
                    width: 24, height: 16, borderRadius: 1,
                    background: isWorking ? "linear-gradient(180deg, #0f172a, #1e293b)" : "#0a0a0a",
                    position: "relative", overflow: "hidden",
                  }}>
                    {isWorking ? <>
                      <div style={{ position:"absolute",top:2,left:2,width:6,height:1.5,background:mc,borderRadius:1 }} />
                      <div style={{ position:"absolute",top:5,left:2,width:12,height:1.5,background:"#334155",borderRadius:1 }} />
                      <div style={{ position:"absolute",top:8,left:2,width:8,height:1.5,background:"#334155",borderRadius:1 }} />
                      <div style={{ position:"absolute",top:11,left:2,width:10,height:1.5,background:mc,borderRadius:1,animation:"blink 1s infinite" }} />
                    </> : (
                      /* 꺼진 모니터 — 스크린세이버 느낌 */
                      <div style={{ position:"absolute",top:6,left:8,width:4,height:4,background:"#222",borderRadius:"50%" }} />
                    )}
                  </div>
                </div>
                <div style={{ width:10, height:3, background: isWorking ? "#555" : "#333" }} />

                {/* 책상 */}
                <div style={{
                  width: 72, height: 18,
                  background: `linear-gradient(180deg, ${isWorking ? "#8b6914" : "#6b5510"}, ${isWorking ? "#6b4f10" : "#5a4510"})`,
                  border: "2px solid #4a3508", borderRadius: 2,
                  marginTop: -1, zIndex: 1,
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "0 5px",
                }}>
                  <div style={{ width:5, height:7, background: isWorking ? "#ddd" : "#aaa", borderRadius:"0 0 1px 1px", border:"1px solid #999" }} />
                  <div style={{ fontSize: 6, color: "#ffd700" }}>{avatar}</div>
                  {isWorking
                    ? <div style={{ width:8, height:6, background:"#f5f5dc", borderRadius:1, border:"1px solid #ccc" }} />
                    : <div style={{ fontSize: 6 }}>☕</div>
                  }
                </div>

                {/* 의자 */}
                <div style={{
                  width: 24, height: 6, background: isWorking ? "#d4a76a" : "#b89055",
                  border: `1px solid ${isWorking ? "#b08840" : "#8a6a30"}`,
                  borderRadius: "6px 6px 1px 1px", marginTop: 1, zIndex: 0,
                }} />

                {/* 캐릭터 */}
                <div style={{
                  marginTop: -4, display: "flex", flexDirection: "column", alignItems: "center",
                  animation: isWorking ? "work 2s ease-in-out infinite" : "none",
                  animationDelay: `${i * 0.3}s`,
                }}>
                  {/* 머리 */}
                  <div style={{
                    width: 14, height: 14, borderRadius: "50%",
                    background: "#fdbcb4", border: "2px solid #e8a090",
                    position: "relative",
                  }}>
                    <div style={{ position: "absolute", top: -2, left: -1, right: -1, height: 7, background: hairColor, borderRadius: "7px 7px 0 0" }} />
                    {/* 눈 — 일하면 뜬 눈, 쉬면 감은 눈 */}
                    {isWorking ? <>
                      <div style={{ position:"absolute",top:6,left:2,width:2,height:2,background:"#333",borderRadius:"50%" }} />
                      <div style={{ position:"absolute",top:6,right:2,width:2,height:2,background:"#333",borderRadius:"50%" }} />
                    </> : <>
                      <div style={{ position:"absolute",top:7,left:2,width:3,height:1,background:"#666",borderRadius:1 }} />
                      <div style={{ position:"absolute",top:7,right:2,width:3,height:1,background:"#666",borderRadius:1 }} />
                    </>}
                  </div>
                  {/* 몸통 */}
                  <div style={{
                    width: 12, height: 10, background: shirtColor,
                    borderRadius: "2px 2px 0 0", marginTop: -1,
                    opacity: isWorking ? 1 : 0.8,
                  }} />
                  {/* 손 — 일하면 타이핑, 쉬면 팔짱 */}
                  {isWorking ? (
                    <div style={{ display: "flex", gap: 8, marginTop: -6 }}>
                      <div style={{ width:3, height:5, background:"#fdbcb4", borderRadius:1, animation:"walk 0.4s infinite" }} />
                      <div style={{ width:3, height:5, background:"#fdbcb4", borderRadius:1, animation:"walk 0.4s infinite 0.2s" }} />
                    </div>
                  ) : (
                    <div style={{ display: "flex", gap: 4, marginTop: -5 }}>
                      <div style={{ width:4, height:3, background:"#fdbcb4", borderRadius:1 }} />
                      <div style={{ width:4, height:3, background:"#fdbcb4", borderRadius:1 }} />
                    </div>
                  )}
                </div>

                {/* 이름표 */}
                <div style={{
                  marginTop: 6, fontSize: 9, fontWeight: 700,
                  color: isWorking ? "#e2e8f0" : "#71717a",
                  fontFamily: "'Courier New', monospace", textAlign: "center",
                }}>
                  {koName}
                </div>
                <div style={{ fontSize: 7, color: mc, fontWeight: 600, fontFamily: "'Courier New', monospace" }}>
                  {(a.model || "").toUpperCase()}
                </div>
                {a.tools && a.tools.length > 0 && (
                  <div style={{ fontSize: 7, color: "#52525b", fontFamily: "'Courier New', monospace" }}>
                    🔧 {a.tools.length}개 도구
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ─── 휴게 공간 ─── */}
        {displayAgents.some(a => !(a.role === "전담" && session.cpu > 0.5)) && (
          <div style={{
            marginTop: 20, padding: "12px 16px",
            background: "#2d3a52", borderRadius: 8, border: "2px solid #3d5a80",
            position: "relative",
          }}>
            <div style={{
              fontSize: 9, color: "#94a3b8", fontWeight: 600, marginBottom: 10,
              fontFamily: "'Courier New', monospace",
            }}>☕ 휴게실</div>

            {/* 휴게 테이블 */}
            <div style={{
              width: 100, height: 16, margin: "0 auto 8px",
              background: "linear-gradient(180deg, #6b4f10, #5a4010)",
              border: "2px solid #4a3508", borderRadius: 10,
              display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            }}>
              <div style={{ fontSize: 8 }}>☕</div>
              <div style={{ fontSize: 8 }}>🍪</div>
              <div style={{ fontSize: 8 }}>📰</div>
            </div>

            {/* 쉬는 에이전트들 */}
            <div style={{
              display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8,
            }}>
              {displayAgents.filter(a => !(a.role === "전담" && session.cpu > 0.5)).map((a, i) => {
                const mc = MODEL_COLORS[a.model] || "#71717a";
                const koName = AGENT_NAME_KO[a.name] || a.name;
                const hairColor = HAIR_COLORS[(displayAgents.indexOf(a)) % HAIR_COLORS.length];
                const avatar = AVATARS[a.name] || "🤖";

                return (
                  <div key={`rest-${a.id}-${a.path}`} style={{
                    display: "flex", flexDirection: "column", alignItems: "center",
                    animation: `slideToSeat 1.2s ease-out ${i * 0.2}s both`,
                  }}>
                    {/* 의자 */}
                    <div style={{
                      width: 20, height: 5, background: "#8b6914",
                      borderRadius: "4px 4px 0 0", marginBottom: 1,
                    }} />
                    {/* 캐릭터 — 앉아서 쉬는 모습 */}
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                      <div style={{
                        width: 12, height: 12, borderRadius: "50%",
                        background: "#fdbcb4", border: "1px solid #d4967a",
                        position: "relative",
                      }}>
                        <div style={{ position: "absolute", top: -2, left: -1, right: -1, height: 6, background: hairColor, borderRadius: "6px 6px 0 0" }} />
                        {/* 감은 눈 */}
                        <div style={{ position:"absolute",top:5,left:2,width:2.5,height:1,background:"#666",borderRadius:1 }} />
                        <div style={{ position:"absolute",top:5,right:2,width:2.5,height:1,background:"#666",borderRadius:1 }} />
                      </div>
                      <div style={{ width: 10, height: 6, background: "#555", borderRadius: "1px 1px 2px 2px", marginTop: -1 }} />
                    </div>
                    {/* 이름 */}
                    <div style={{ fontSize: 7, color: "#94a3b8", fontFamily: "'Courier New', monospace", marginTop: 3, textAlign: "center" }}>
                      {koName}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 장식 */}
        <div style={{ position: "absolute", bottom: 16, left: 16, fontSize: 20 }}>🪴</div>
        <div style={{ position: "absolute", bottom: 16, right: 16, fontSize: 20 }}>🪴</div>
        <div style={{ position: "absolute", top: 56, left: 12, fontSize: 16 }}>🌿</div>
      </div>

      {/* 하단 바 */}
      <div style={{
        background: "#1a1a2e", borderTop: "2px solid #333",
        padding: "8px 16px", display: "flex", gap: 10, alignItems: "center",
      }}>
        <button style={{
          padding: "4px 12px", borderRadius: 4,
          border: "1px solid #4ade80", background: "transparent",
          color: "#4ade80", fontSize: 11, fontWeight: 600,
          fontFamily: "'Courier New', monospace", cursor: "pointer",
        }} onClick={onBack}>
          ← 돌아가기
        </button>
        <div style={{
          fontSize: 10, color: "#94a3b8",
          fontFamily: "'Courier New', monospace",
        }}>
          세션 PID:{session.pid} · CPU:{session.cpu}% · MEM:{session.mem}%
        </div>
        <div style={{
          marginLeft: "auto", fontSize: 10,
          padding: "3px 10px", borderRadius: 4,
          border: "1px solid #334155", color: "#64748b",
          fontFamily: "'Courier New', monospace",
        }}>
          {session.type} 세션
        </div>
      </div>
    </div>
  );
}

function MonitorPanel({ data }) {
  // 에이전트 데이터 (기존)
  const agentData = data;

  // 시스템 현황 (새로 fetch)
  const [system, setSystem] = useState(null);
  const [sysLoading, setSysLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState(null); // 클릭된 세션 객체
  const [showFocusBtn, setShowFocusBtn] = useState(false); // 창 전환 버튼 표시 여부
  const [killTarget, setKillTarget] = useState(null); // 종료 대상 세션
  const [killAnalysis, setKillAnalysis] = useState(null); // 영향 분석 결과
  const [killLoading, setKillLoading] = useState(false);
  const [killing, setKilling] = useState(false);

  // 원격 기기
  const [remoteDevices, setRemoteDevices] = useState(() => {
    try { return JSON.parse(localStorage.getItem("claude-remote-devices") || "[]"); } catch { return []; }
  });
  const [remoteData, setRemoteData] = useState({}); // { url: { status, device, loading, error } }
  const [showAddRemote, setShowAddRemote] = useState(false);
  const [newRemoteUrl, setNewRemoteUrl] = useState("");
  const [newRemoteName, setNewRemoteName] = useState("");

  const loadSystem = () => {
    setSysLoading(true);
    fetch("/api/system/status")
      .then(r => r.json())
      .then(setSystem)
      .catch(() => setSystem(null))
      .finally(() => setSysLoading(false));
  };

  useEffect(() => {
    loadSystem();
    const interval = setInterval(loadSystem, 10000); // 10초마다 갱신
    return () => clearInterval(interval);
  }, []);

  // 원격 기기 데이터 로드
  const loadRemoteDevices = useCallback(() => {
    remoteDevices.forEach(dev => {
      setRemoteData(prev => ({ ...prev, [dev.url]: { ...prev[dev.url], loading: true } }));

      Promise.all([
        fetch(`${dev.url}/api/system/status`).then(r => r.json()),
        fetch(`${dev.url}/api/device/info`).then(r => r.json()),
      ])
      .then(([status, device]) => {
        setRemoteData(prev => ({ ...prev, [dev.url]: { status, device, loading: false, error: null } }));
      })
      .catch(err => {
        setRemoteData(prev => ({ ...prev, [dev.url]: { status: null, device: null, loading: false, error: err.message } }));
      });
    });
  }, [remoteDevices]);

  useEffect(() => {
    loadRemoteDevices();
    const interval = setInterval(loadRemoteDevices, 15000); // 15초마다
    return () => clearInterval(interval);
  }, [loadRemoteDevices]);

  // 원격 기기 추가/삭제
  const addRemoteDevice = () => {
    if (!newRemoteUrl) return;
    let url = newRemoteUrl.trim();
    if (!url.startsWith("http")) url = "http://" + url;
    if (url.endsWith("/")) url = url.slice(0, -1);
    const name = newRemoteName.trim() || url;
    const updated = [...remoteDevices, { url, name }];
    setRemoteDevices(updated);
    localStorage.setItem("claude-remote-devices", JSON.stringify(updated));
    setShowAddRemote(false);
    setNewRemoteUrl("");
    setNewRemoteName("");
  };

  const removeRemoteDevice = (url) => {
    const updated = remoteDevices.filter(d => d.url !== url);
    setRemoteDevices(updated);
    localStorage.setItem("claude-remote-devices", JSON.stringify(updated));
    setRemoteData(prev => { const n = {...prev}; delete n[url]; return n; });
  };

  const analyzeKill = async (session) => {
    setKillTarget(session);
    setKillLoading(true);
    setKillAnalysis(null);
    try {
      const res = await fetch("/api/session/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pid: session.pid, type: session.type, workspace: session.workspace }),
      });
      const data = await res.json();
      setKillAnalysis(data);
    } catch (e) {
      setKillAnalysis({ error: e.message });
    } finally {
      setKillLoading(false);
    }
  };

  const confirmKill = async () => {
    if (!killTarget) return;
    setKilling(true);
    try {
      const res = await fetch("/api/session/kill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pid: killTarget.pid }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setKillTarget(null);
      setKillAnalysis(null);
      // 2초 후 세션 목록 새로고침 (프로세스 종료 대기)
      setTimeout(loadSystem, 2000);
    } catch (e) {
      alert("종료 실패: " + e.message);
    } finally {
      setKilling(false);
    }
  };

  const agents = agentData?.agents || [];
  const sessions = system?.sessions || [];

  // 세션별 아이콘
  const sessionIcons = { CLI: "💻", Desktop: "🖥️", Channel: "📡", IDE: "⌨️" };

  // 세션별 색상
  const sessionColors = { CLI: "#a78bfa", Desktop: "#60a5fa", Channel: "#fbbf24", IDE: "#34d399" };

  return (
    <div>
      <style>{`
        @keyframes walk { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-3px)} }
        @keyframes blink { 0%,90%,100%{opacity:1} 95%{opacity:0.3} }
        @keyframes typing { 0%{content:"."} 33%{content:".."} 66%{content:"..."} }
        @keyframes slideToSeat {
          0% { opacity:0; transform:translateY(-20px) translateX(30px); }
          30% { opacity:1; transform:translateY(-10px) translateX(15px); }
          60% { transform:translateY(-3px) translateX(5px); }
          80% { transform:translateY(2px) translateX(0); }
          100% { opacity:1; transform:translateY(0) translateX(0); }
        }
        @keyframes pulse-dot { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes work { 0%{transform:rotate(0)} 25%{transform:rotate(-2deg)} 75%{transform:rotate(2deg)} 100%{transform:rotate(0)} }
      `}</style>

      <div style={S.spaceBetween}>
        <div>
          <div style={S.cardTitle}>모니터</div>
          <div style={{ fontSize: 13, color: "#71717a", marginTop: 2 }}>
            실행 중인 세션과 에이전트 배치 현황
          </div>
        </div>
        <button style={S.btnSecondary} onClick={loadSystem}>
          🔄 새로고침
        </button>
      </div>

      {/* ─── 섹션 1: 시스템 현황 카드 ─── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10, marginTop: 16, marginBottom: 24 }}>
        <div style={S.statCard}>
          <div style={S.statLabel}>Claude CLI</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: system?.cli ? "#4ade80" : "#f87171" }}>
            {system?.cli ? system.cli.version : "미설치"}
          </div>
          {system?.cli?.path && (
            <div style={{ fontSize: 10, color: "#52525b", marginTop: 4, fontFamily: "monospace" }}>
              {system.cli.path}
            </div>
          )}
        </div>
        <div style={S.statCard}>
          <div style={S.statLabel}>활성 세션</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#a78bfa" }}>
            {sessions.length}
          </div>
          <div style={{ fontSize: 10, color: "#52525b", marginTop: 4 }}>프로세스 기준</div>
        </div>
      </div>

      {/* ─── 원격 기기 ─── */}
      <div style={{ marginTop: 20, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <div style={{ fontSize: 14, fontWeight: 600 }}>🌐 원격 기기</div>
          <button style={S.btnSmall} onClick={() => setShowAddRemote(!showAddRemote)}>
            + 기기 추가
          </button>
        </div>

        {/* 추가 폼 */}
        {showAddRemote && (
          <div style={{
            padding: 12, borderRadius: 8, marginBottom: 10,
            background: "#18181b", border: "1px solid #27272a",
            display: "flex", gap: 8, alignItems: "flex-end",
          }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 10, color: "#71717a", marginBottom: 4 }}>기기 이름</div>
              <input
                style={{ ...S.editTitleInput, fontSize: 12, padding: "6px 10px" }}
                placeholder="맥미니"
                value={newRemoteName}
                onChange={e => setNewRemoteName(e.target.value)}
              />
            </div>
            <div style={{ flex: 2 }}>
              <div style={{ fontSize: 10, color: "#71717a", marginBottom: 4 }}>대시보드 URL (예: 192.168.0.10:5173)</div>
              <input
                style={{ ...S.editTitleInput, fontSize: 12, padding: "6px 10px" }}
                placeholder="192.168.0.10:5173"
                value={newRemoteUrl}
                onChange={e => setNewRemoteUrl(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addRemoteDevice()}
              />
            </div>
            <button style={S.btnPrimary} onClick={addRemoteDevice}>추가</button>
          </div>
        )}

        {/* 원격 기기 카드 */}
        {remoteDevices.length === 0 ? (
          <div style={{ fontSize: 12, color: "#52525b", textAlign: "center", padding: 16 }}>
            등록된 원격 기기가 없습니다. 같은 네트워크의 다른 맥에서 대시보드를 실행하고 여기에 추가하세요.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {remoteDevices.map(dev => {
              const rd = remoteData[dev.url] || {};
              const remoteSessions = rd.status?.sessions || [];
              const isOnline = !rd.loading && !rd.error && rd.status;

              return (
                <div key={dev.url} style={{
                  borderRadius: 8, overflow: "hidden",
                  border: `1px solid ${isOnline ? "#27272a" : "#ef444433"}`,
                  background: "#18181b",
                }}>
                  {/* 헤더 */}
                  <div style={{
                    padding: "8px 12px", display: "flex", alignItems: "center", gap: 8,
                    background: "#111118", borderBottom: "1px solid #27272a",
                  }}>
                    <span style={{
                      width: 8, height: 8, borderRadius: "50%",
                      background: rd.loading ? "#fbbf24" : isOnline ? "#4ade80" : "#ef4444",
                      animation: rd.loading ? "pulse-dot 1s infinite" : "none",
                    }} />
                    <span style={{ fontSize: 12, fontWeight: 600, color: "#e2e8f0" }}>
                      {dev.name}
                    </span>
                    {rd.device && (
                      <span style={{ fontSize: 9, color: "#52525b" }}>
                        {rd.device.hostname} · {rd.device.model}
                      </span>
                    )}
                    <span style={{ fontSize: 9, color: "#3f3f46", fontFamily: "monospace" }}>{dev.url}</span>
                    {isOnline && (
                      <span style={{ fontSize: 10, color: "#4ade80", marginLeft: "auto" }}>
                        {remoteSessions.length}개 세션
                      </span>
                    )}
                    {rd.error && (
                      <span style={{ fontSize: 10, color: "#f87171", marginLeft: "auto" }}>연결 실패</span>
                    )}
                    <button
                      style={{ ...S.btnDanger, padding: "2px 6px", fontSize: 9, marginLeft: isOnline || rd.error ? 8 : "auto" }}
                      onClick={() => removeRemoteDevice(dev.url)}
                    >✕</button>
                  </div>

                  {/* 원격 세션 목록 (컴팩트) */}
                  {isOnline && remoteSessions.length > 0 && (
                    <div style={{ padding: 8, display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {remoteSessions.map((s, i) => {
                        const typeKo = { CLI: "터미널", Desktop: "데스크탑", Channel: "채널", IDE: "에디터" }[s.type] || s.type;
                        const color = { CLI: "#a78bfa", Desktop: "#60a5fa", Channel: "#fbbf24", IDE: "#34d399" }[s.type] || "#a78bfa";
                        const projName = s.project || s.workspace?.split('/').pop() || "?";
                        const isActive = s.cpu > 0.5;
                        return (
                          <div key={i} style={{
                            padding: "4px 10px", borderRadius: 6,
                            background: "#09090b", border: `1px solid ${isActive ? color + "44" : "#27272a"}`,
                            fontSize: 10, display: "flex", alignItems: "center", gap: 6,
                          }}>
                            <span style={{ color }}>{typeKo}</span>
                            <span style={{ fontWeight: 600, color: "#d4d4d8" }}>{projName}</span>
                            <span style={{ color: "#52525b" }}>CPU:{s.cpu}%</span>
                            {isActive && <span style={{ color: "#4ade80", fontSize: 8 }}>●</span>}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ─── 섹션 2: 사무실 맵 (활성 세션) ─── */}
      {selectedSession ? (
        <InnerOffice session={selectedSession} agents={agents} onBack={() => setSelectedSession(null)} />
      ) : (
      <div style={{
        borderRadius: 8, overflow: "hidden",
        border: "2px solid #5a3a1a",
      }}>
        {/* 사무실 헤더 */}
        <div style={{
          background: "#2d3a52", padding: "8px 16px",
          borderBottom: "4px solid #8b6914",
          display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 14 }}>🏢</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#e2e8f0", fontFamily: "'Courier New', monospace" }}>
              사무실
            </span>
            <span style={{ fontSize: 10, color: "#94a3b8", fontFamily: "'Courier New', monospace" }}>
              <span style={{ color: "#4ade80", animation: "pulse-dot 2s infinite" }}>●</span> {sessions.length}명 근무
            </span>
          </div>
          <button style={{
            padding: "3px 10px", borderRadius: 3,
            border: "1px solid #4ade8066", background: "transparent",
            color: "#4ade80", fontSize: 10, fontWeight: 600,
            fontFamily: "'Courier New', monospace", cursor: "pointer",
          }} onClick={loadSystem}>↻ 새로고침</button>
          <button style={{
            padding: "3px 10px", borderRadius: 3,
            border: `1px solid ${showFocusBtn ? "#4ade8066" : "#3f3f46"}`,
            background: showFocusBtn ? "#4ade8015" : "transparent",
            color: showFocusBtn ? "#4ade80" : "#52525b",
            fontSize: 10, fontWeight: 600,
            fontFamily: "'Courier New', monospace", cursor: "pointer",
          }} onClick={() => setShowFocusBtn(!showFocusBtn)}>
            🖥 창 전환 {showFocusBtn ? "ON" : "OFF"}
          </button>
        </div>

        {/* 세션 테이블 */}
        <div style={{ background: "#111118", padding: 0 }}>
          {sessions.length === 0 && !sysLoading ? (
            <div style={{ textAlign: "center", padding: 30, color: "#52525b", fontSize: 12 }}>
              실행 중인 세션이 없습니다
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, fontFamily: "'Courier New', monospace" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #27272a", background: "#18181b" }}>
                  <th style={{ padding: "8px 12px", textAlign: "left", color: "#71717a", fontWeight: 600, fontSize: 10 }}>상태</th>
                  <th style={{ padding: "8px 12px", textAlign: "left", color: "#71717a", fontWeight: 600, fontSize: 10 }}>프로젝트</th>
                  <th style={{ padding: "8px 12px", textAlign: "left", color: "#71717a", fontWeight: 600, fontSize: 10 }}>경로</th>
                  <th style={{ padding: "8px 12px", textAlign: "left", color: "#71717a", fontWeight: 600, fontSize: 10 }}>유형</th>
                  <th style={{ padding: "8px 12px", textAlign: "right", color: "#71717a", fontWeight: 600, fontSize: 10 }}>CPU</th>
                  <th style={{ padding: "8px 12px", textAlign: "right", color: "#71717a", fontWeight: 600, fontSize: 10 }}>PID</th>
                  <th style={{ padding: "8px 12px", textAlign: "right", color: "#71717a", fontWeight: 600, fontSize: 10 }}>종료</th>
                </tr>
              </thead>
              <tbody>
              {sessions.map((s) => {
                const color = sessionColors[s.type] || "#a78bfa";
                const icon = sessionIcons[s.type] || "🤖";
                const projName = s.project || s.workspace.split('/').pop() || '?';
                const shortPath = (s.workspace || "").replace(/^\/Users\/[^/]+\/Desktop\//, "").replace(/^\/Users\/[^/]+\//, "~/");
                const isActive = s.cpu > 0.5;
                const typeKo = { CLI: "터미널", Desktop: "데스크탑", Channel: "채널", IDE: "에디터" }[s.type] || s.type;

                return (
                  <tr key={s.pid}
                    style={{ borderBottom: "1px solid #1e1e28", cursor: "pointer", transition: "background .1s" }}
                    onClick={() => setSelectedSession(s)}
                    onMouseOver={e => e.currentTarget.style.background = "#1e1e28"}
                    onMouseOut={e => e.currentTarget.style.background = "transparent"}
                  >
                    {/* 상태 */}
                    <td style={{ padding: "6px 12px" }}>
                      {isActive
                        ? <span style={{ color: "#4ade80", fontSize: 10 }}>● 작업 중</span>
                        : <span style={{ color: "#52525b", fontSize: 10 }}>○ 대기</span>
                      }
                    </td>
                    {/* 프로젝트 */}
                    <td style={{ padding: "6px 12px", fontWeight: 600, color: "#e2e8f0", maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {projName}
                    </td>
                    {/* 경로 */}
                    <td style={{ padding: "6px 12px", color: "#71717a", fontSize: 10, maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={s.workspace}>
                      {shortPath}
                    </td>
                    {/* 유형 */}
                    <td style={{ padding: "6px 12px" }}>
                      <span style={{ padding: "2px 6px", borderRadius: 3, background: color + "22", color, fontSize: 10, fontWeight: 600 }}>
                        {icon} {typeKo}
                      </span>
                    </td>
                    {/* CPU */}
                    <td style={{ padding: "6px 12px", textAlign: "right", color: s.cpu > 5 ? "#f87171" : s.cpu > 1 ? "#fbbf24" : "#52525b", fontWeight: s.cpu > 1 ? 600 : 400 }}>
                      {s.cpu}%
                    </td>
                    {/* PID */}
                    <td style={{ padding: "6px 12px", textAlign: "right", color: "#3f3f46", fontSize: 10 }}>
                      {s.pid}
                    </td>
                    {/* 작업 버튼 */}
                    <td style={{ padding: "6px 12px", textAlign: "right" }} onClick={e => e.stopPropagation()}>
                      <div style={{ display: "flex", gap: 4, justifyContent: "flex-end" }}>
                        {showFocusBtn && (
                          <button style={{
                            padding: "2px 6px", borderRadius: 3,
                            border: "1px solid #4ade8044", background: "transparent",
                            color: "#4ade80", fontSize: 9, cursor: "pointer",
                          }} onClick={() => fetch("/api/focus-session", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({pid:s.pid,type:s.type}) })}>
                            🖥
                          </button>
                        )}
                        <button
                          title="프로세스 종료"
                          style={{
                            padding: "2px 6px", borderRadius: 3,
                            border: "1px solid #ef444444", background: "transparent",
                            color: "#f87171", fontSize: 9, cursor: "pointer",
                          }} onClick={() => analyzeKill(s)}>
                          종료
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              </tbody>
            </table>
          )}
        </div>
      </div>
      )}

      {/* ─── 섹션 3: 에이전트 배치도 (기존) ─── */}
      <div style={{ fontSize: 15, fontWeight: 600, marginTop: 28, marginBottom: 12 }}>🤖 에이전트 배치</div>

      {(() => {
        const groups = {};
        agents.forEach(a => {
          const key = a.scope === "global" ? "🌐 글로벌" : a.scope === "plugin" ? "🔌 플러그인" : `📁 ${a.scopeLabel}`;
          if (!groups[key]) groups[key] = [];
          groups[key].push(a);
        });

        const MODEL_COLORS_MAP = { opus: "#a78bfa", sonnet: "#60a5fa", haiku: "#34d399" };
        const AVATARS = {
          "architect":"🏛️","build-error-resolver":"🔧","chief-of-staff":"📋","code-reviewer":"🔍",
          "database-reviewer":"🗄️","doc-updater":"📝","e2e-runner":"🏃","go-build-resolver":"🐹",
          "go-reviewer":"🐹","harness-optimizer":"⚙️","loop-operator":"🔄","planner":"📐",
          "python-reviewer":"🐍","refactor-cleaner":"🧹","security-reviewer":"🛡️","tdd-guide":"🧪",
          "pm-po":"📊","backend":"⚡","frontend":"🎨","ui-ux":"✏️","qa-ops":"✅","marketing-copy":"📣",
        };

        return Object.entries(groups).map(([groupName, groupAgents]) => (
          <div key={groupName} style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#a1a1aa", marginBottom: 8, paddingBottom: 4, borderBottom: "1px solid #27272a" }}>
              {groupName} <span style={{ fontSize: 11, color: "#52525b" }}>{groupAgents.length}명</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))", gap: 8 }}>
              {groupAgents.map(a => {
                const mc = MODEL_COLORS_MAP[a.model] || "#71717a";
                return (
                  <div key={a.id+a.path} style={{
                    background: "#18181b", border: "1px solid #27272a", borderRadius: 10,
                    padding: "10px 6px", textAlign: "center", position: "relative",
                  }} title={a.description}>
                    <div style={{ position:"absolute",top:0,left:0,right:0,height:2,background:mc,borderRadius:"10px 10px 0 0" }} />
                    <div style={{ fontSize: 24, animation: "walk 3s ease-in-out infinite", animationDelay: `${Math.random()*2}s` }}>
                      {AVATARS[a.name] || "🤖"}
                    </div>
                    <div style={{ fontSize: 9, fontWeight: 600, color: "#d4d4d8", marginTop: 4, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                      {AGENT_NAME_KO[a.name] || a.name}
                    </div>
                    <div style={{ fontSize: 8, color: mc, fontWeight: 600 }}>{(a.model||"").toUpperCase()}</div>
                  </div>
                );
              })}
            </div>
          </div>
        ));
      })()}

      {/* ─── 섹션 4: 설치된 패키지 ─── */}
      {system?.packages && system.packages.length > 0 && (
        <>
          <div style={{ fontSize: 15, fontWeight: 600, marginTop: 28, marginBottom: 12 }}>📦 설치된 패키지</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {system.packages.map((p, i) => (
              <div key={i} style={{
                background: "#18181b", border: "1px solid #27272a", borderRadius: 10,
                padding: "8px 14px", display: "flex", alignItems: "center", gap: 8,
              }}>
                <span>{p.type === "plugin" ? "🔌" : "📦"}</span>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>{p.name}</div>
                  <div style={{ fontSize: 10, color: "#52525b" }}>v{p.version} · {p.source}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* 범례 */}
      <div style={{
        marginTop: 20, padding: 12, borderRadius: 10,
        background: "#18181b", border: "1px solid #27272a",
        display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap",
        fontSize: 11, color: "#71717a",
      }}>
        <span>💻 CLI</span>
        <span>🖥️ Desktop</span>
        <span>📡 Channel</span>
        <span>⌨️ IDE</span>
        <span style={{ color: "#a78bfa" }}>■ Opus</span>
        <span style={{ color: "#60a5fa" }}>■ Sonnet</span>
        <span style={{ color: "#34d399" }}>■ Haiku</span>
      </div>

      {/* ─── 세션 종료 영향 분석 모달 ─── */}
      {killTarget && (
        <div style={S.modalOverlay}>
          <div style={{ ...S.modalBox, maxWidth: 500 }}>
            {/* 제목 */}
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
              세션 종료
            </div>
            <div style={{ fontSize: 12, color: "#71717a", marginBottom: 16 }}>
              PID: {killTarget.pid} · {killTarget.project || killTarget.workspace?.split('/').pop() || '?'}
            </div>

            {killLoading ? (
              <div style={{ textAlign: "center", padding: 20, color: "#71717a" }}>영향 분석 중...</div>
            ) : killAnalysis?.error ? (
              <div style={{ color: "#f87171", padding: 12 }}>분석 실패: {killAnalysis.error}</div>
            ) : killAnalysis && (
              <div>
                {/* 권장 사항 */}
                <div style={{
                  padding: "8px 14px", borderRadius: 8, marginBottom: 12,
                  background: killAnalysis.isDangerous ? "#ef444415" : killAnalysis.hasWarnings ? "#fbbf2415" : "#16a34a15",
                  border: `1px solid ${killAnalysis.isDangerous ? "#ef444433" : killAnalysis.hasWarnings ? "#fbbf2433" : "#16a34a33"}`,
                  color: killAnalysis.isDangerous ? "#f87171" : killAnalysis.hasWarnings ? "#fbbf24" : "#4ade80",
                  fontSize: 13, fontWeight: 600,
                }}>
                  {killAnalysis.isDangerous ? "\u26a0\ufe0f" : killAnalysis.hasWarnings ? "\u26a1" : "\u2705"} {killAnalysis.recommendation}
                </div>

                {/* 세션 정보 */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "#71717a", marginBottom: 6 }}>세션 정보</div>
                  {(killAnalysis.impacts || []).map((imp, i) => (
                    <div key={i} style={{
                      display: "flex", justifyContent: "space-between",
                      padding: "4px 10px", fontSize: 12, color: "#a1a1aa",
                      borderBottom: "1px solid #27272a11",
                    }}>
                      <span style={{ color: "#71717a" }}>{imp.label}</span>
                      <span style={{ fontFamily: "monospace" }}>{imp.detail}</span>
                    </div>
                  ))}
                </div>

                {/* 경고 */}
                {killAnalysis.warnings && killAnalysis.warnings.length > 0 && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "#71717a", marginBottom: 6 }}>영향 분석</div>
                    {killAnalysis.warnings.map((w, i) => (
                      <div key={i} style={{
                        padding: "6px 10px", borderRadius: 6, marginBottom: 4,
                        background: w.level === "danger" ? "#ef444411" : "#fbbf2411",
                        border: `1px solid ${w.level === "danger" ? "#ef444422" : "#fbbf2422"}`,
                        fontSize: 12, color: w.level === "danger" ? "#f87171" : "#fbbf24",
                        display: "flex", alignItems: "flex-start", gap: 6,
                      }}>
                        <span style={{ flexShrink: 0 }}>{w.level === "danger" ? "\ud83d\udd34" : "\ud83d\udfe1"}</span>
                        <span>{w.message}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* 경고 없으면 안전 메시지 */}
                {(!killAnalysis.warnings || killAnalysis.warnings.length === 0) && (
                  <div style={{
                    padding: "8px 10px", borderRadius: 6, marginBottom: 12,
                    background: "#16a34a11", border: "1px solid #16a34a22",
                    fontSize: 12, color: "#4ade80",
                  }}>
                    \ud83d\udfe2 이 세션은 안전하게 종료할 수 있습니다. 진행 중인 작업이 없습니다.
                  </div>
                )}
              </div>
            )}

            {/* 버튼 */}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <button style={S.modalCancel} onClick={() => { setKillTarget(null); setKillAnalysis(null); }}>
                취소
              </button>
              <button
                style={{
                  padding: "8px 20px", borderRadius: 8, border: "none",
                  background: killAnalysis?.isDangerous ? "#ef4444" : "#f87171",
                  color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer",
                  opacity: killing ? 0.5 : 1,
                }}
                onClick={confirmKill}
                disabled={killing || killLoading}
              >
                {killing ? "종료 중..." : "세션 종료"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ──────────────────── 능력 맵 패널 ──────────────────────────── */
function CapabilitiesPanel({ agents, skills, connectors, hooks, plugins, settings }) {
  const [open, setOpen] = useState({ agents: true, skills: true, connectors: true, hooks: true, plugins: true });
  const [expandedItems, setExpandedItems] = useState({});

  const toggle = (cat) => setOpen(prev => ({ ...prev, [cat]: !prev[cat] }));
  const toggleItem = (key) => setExpandedItems(prev => ({ ...prev, [key]: !prev[key] }));

  const agentList = agents?.agents || [];
  const skillList = Array.isArray(skills) ? skills : [];
  const connectorList = connectors?.platform || (Array.isArray(connectors) ? connectors : []);
  const hookList = hooks?.hooks || [];
  const permAllow = hooks?.permissions?.allow || [];
  const permDeny = hooks?.permissions?.deny || [];

  const pluginList = Array.isArray(plugins)
    ? plugins.map(p => ({ id: p.name, name: p.name }))
    : plugins?.plugins
      ? Object.entries(plugins.plugins).map(([key, installs]) => {
          const latest = Array.isArray(installs) ? installs[installs.length - 1] : installs;
          return { id: key, name: key.split("@")[0], ...latest };
        })
      : [];

  const totalTools = connectorList.reduce((sum, c) => sum + (c.tools?.length || 0), 0);

  const renderCategory = (key, icon, title, count, color, children) => (
    <div key={key} style={{ marginBottom: 12 }}>
      <button
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: 10,
          padding: "12px 16px", borderRadius: open[key] ? "10px 10px 0 0" : 10,
          background: "#18181b", border: "1px solid #27272a",
          borderBottom: open[key] ? "none" : "1px solid #27272a",
          cursor: "pointer", fontFamily: "inherit", color: "#e2e8f0",
          transition: "all .15s",
        }}
        onClick={() => toggle(key)}
      >
        <span style={{ fontSize: 20 }}>{icon}</span>
        <span style={{ flex: 1, textAlign: "left", fontSize: 14, fontWeight: 600 }}>{title}</span>
        <span style={{
          padding: "2px 10px", borderRadius: 20,
          background: color + "22", color: color,
          fontSize: 12, fontWeight: 700,
        }}>{count}</span>
        <span style={{ color: "#52525b", fontSize: 14 }}>{open[key] ? "\u25BC" : "\u25B6"}</span>
      </button>
      {open[key] && (
        <div style={{
          background: "#111118", border: "1px solid #27272a", borderTop: "none",
          borderRadius: "0 0 10px 10px", padding: 12,
        }}>
          {children}
        </div>
      )}
    </div>
  );

  const renderItem = (itemKey, icon, name, subtitle, details, accentColor) => (
    <div key={itemKey} style={{ marginBottom: 4 }}>
      <button
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: 8,
          padding: "8px 12px", borderRadius: expandedItems[itemKey] ? "8px 8px 0 0" : 8,
          background: expandedItems[itemKey] ? "#1e1e28" : "transparent",
          border: "1px solid transparent",
          cursor: "pointer", fontFamily: "inherit", color: "#d4d4d8",
          fontSize: 13, textAlign: "left",
          transition: "background .1s",
        }}
        onClick={() => toggleItem(itemKey)}
        onMouseOver={e => { if (!expandedItems[itemKey]) e.currentTarget.style.background = "#18181b"; }}
        onMouseOut={e => { if (!expandedItems[itemKey]) e.currentTarget.style.background = "transparent"; }}
      >
        <span style={{ fontSize: 16, flexShrink: 0 }}>{icon}</span>
        <span style={{ flex: 1, fontWeight: 600 }}>{name}</span>
        {subtitle && <span style={{ fontSize: 11, color: "#71717a" }}>{subtitle}</span>}
        <span style={{ color: "#3f3f46", fontSize: 12 }}>{expandedItems[itemKey] ? "\u25BC" : "\u25B6"}</span>
      </button>
      {expandedItems[itemKey] && (
        <div style={{
          padding: "8px 12px 10px 38px",
          background: "#1e1e28", borderRadius: "0 0 8px 8px",
          fontSize: 12, color: "#a1a1aa", lineHeight: 1.7,
          overflowX: "auto",
        }}>
          {details}
        </div>
      )}
    </div>
  );

  // 플로우 다이어그램 렌더러
  const FlowDiagram = ({ steps }) => (
    <div style={{
      display: "flex", alignItems: "center", gap: 0,
      padding: "12px 0", overflowX: "auto",
      flexWrap: "nowrap",
    }}>
      {steps.map((step, i) => (
        <React.Fragment key={i}>
          {/* 스텝 박스 */}
          <div style={{
            padding: "8px 12px", borderRadius: 8, flexShrink: 0,
            background: step.color || "#18181b",
            border: `1px solid ${step.borderColor || "#27272a"}`,
            textAlign: "center", minWidth: 80,
          }}>
            <div style={{ fontSize: 18, marginBottom: 4 }}>{step.icon}</div>
            <div style={{ fontSize: 10, fontWeight: 600, color: step.textColor || "#e2e8f0" }}>{step.label}</div>
            {step.sub && <div style={{ fontSize: 8, color: "#71717a", marginTop: 2 }}>{step.sub}</div>}
          </div>
          {/* 화살표 */}
          {i < steps.length - 1 && (
            <div style={{ padding: "0 4px", color: "#3f3f46", fontSize: 16, flexShrink: 0 }}>{"\u2192"}</div>
          )}
        </React.Fragment>
      ))}
    </div>
  );

  // 아웃풋 예시 렌더러
  const OutputExample = ({ title, content, type }) => (
    <div style={{
      marginTop: 8, borderRadius: 8, overflow: "hidden",
      border: "1px solid #27272a",
    }}>
      <div style={{
        padding: "4px 10px", background: "#1e1e28",
        fontSize: 10, fontWeight: 600,
        color: type === "code" ? "#a3e635" : type === "data" ? "#60a5fa" : type === "action" ? "#fbbf24" : "#d4d4d8",
        display: "flex", alignItems: "center", gap: 6,
      }}>
        {type === "code" ? "\uD83D\uDCC4" : type === "data" ? "\uD83D\uDCCA" : type === "action" ? "\u26A1" : "\uD83D\uDCCB"} {title}
      </div>
      <pre style={{
        margin: 0, padding: "8px 10px",
        background: "#09090b", fontSize: 10, lineHeight: 1.5,
        color: type === "code" ? "#a3e635" : "#94a3b8",
        fontFamily: "'JetBrains Mono', monospace",
        whiteSpace: "pre-wrap", maxHeight: 120, overflowY: "auto",
      }}>{content}</pre>
    </div>
  );

  return (
    <div>
      <div style={S.cardTitle}>능력 맵</div>
      <div style={{ fontSize: 13, color: "#71717a", marginBottom: 8 }}>
        설치된 모든 에이전트, 스킬, 커넥터, 훅, 플러그인이 무엇을 할 수 있는지 확인합니다
      </div>

      {/* 요약 통계 */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { label: "에이전트", value: agentList.length, color: "#a78bfa" },
          { label: "스킬", value: skillList.length, color: "#34d399" },
          { label: "커넥터 도구", value: totalTools, color: "#60a5fa" },
          { label: "훅", value: hookList.length, color: "#fbbf24" },
          { label: "허용 권한", value: permAllow.length, color: "#4ade80" },
          { label: "플러그인", value: pluginList.length, color: "#f472b6" },
        ].map(s => (
          <div key={s.label} style={{
            padding: "6px 14px", borderRadius: 8, background: s.color + "11",
            border: `1px solid ${s.color}33`, fontSize: 12,
          }}>
            <span style={{ color: s.color, fontWeight: 700 }}>{s.value}</span>
            <span style={{ color: "#71717a", marginLeft: 4 }}>{s.label}</span>
          </div>
        ))}
      </div>

      {/* 에이전트 */}
      {renderCategory("agents", "\uD83E\uDD16", "에이전트", `${agentList.length}개`, "#a78bfa",
        agentList.map(a => {
          const koName = AGENT_NAME_KO[a.name] || a.name;
          const mc = { opus: "#a78bfa", sonnet: "#60a5fa", haiku: "#34d399" }[a.model] || "#71717a";
          return renderItem(`agent-${a.id}-${a.path}`, "\uD83E\uDD16", koName, `${a.model} \u00B7 ${(a.tools||[]).length}개 도구`,
            <div>
              {/* 작동 원리 */}
              <div style={{ fontSize: 10, fontWeight: 600, color: "#71717a", marginBottom: 4 }}>작동 원리</div>
              <FlowDiagram steps={[
                { icon: "\uD83D\uDCAC", label: "사용자 요청", sub: "코드 작성/리뷰/수정", color: "#1e293b", borderColor: "#334155", textColor: "#e2e8f0" },
                { icon: "\uD83E\uDD16", label: koName, sub: a.model, color: mc + "15", borderColor: mc + "44", textColor: mc },
                { icon: "\uD83D\uDD27", label: "도구 실행", sub: (a.tools||[]).slice(0,3).join(", "), color: "#1e293b", borderColor: "#334155", textColor: "#e2e8f0" },
                { icon: a.name.includes("reviewer") ? "\uD83D\uDCCB" : a.name.includes("planner") ? "\uD83D\uDCD0" : "\uD83D\uDCBB",
                  label: a.name.includes("reviewer") ? "리뷰 결과" : a.name.includes("planner") ? "실행 계획" : a.name.includes("builder")||a.name.includes("resolver") ? "수정된 코드" : "작업 결과",
                  sub: "사용자에게 반환",
                  color: "#16a34a15", borderColor: "#16a34a44", textColor: "#4ade80" },
              ]} />

              {/* 사용 가능 도구 */}
              {a.tools && a.tools.length > 0 && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: 10, fontWeight: 600, color: "#71717a", marginBottom: 4 }}>사용 가능 도구</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {a.tools.map(t => (
                      <span key={t} style={{ padding: "2px 8px", borderRadius: 4, background: mc + "15", color: mc, fontSize: 10, fontFamily: "monospace" }}>{t}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* 아웃풋 예시 */}
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 10, fontWeight: 600, color: "#71717a", marginBottom: 4 }}>출력 예시</div>
                {a.name.includes("reviewer") ? (
                  <OutputExample title="코드 리뷰 결과" type="code" content={"\u2705 보안: 문제 없음\n\u26A0\uFE0F 성능: line 42 \u2014 O(n\u00B2) 루프를 O(n)으로 개선 가능\n\u274C 버그: line 87 \u2014 null 체크 누락\n\n권장 수정:\n- src/api/handler.ts:42 \u2192 Map 사용으로 변경\n- src/api/handler.ts:87 \u2192 optional chaining 추가"} />
                ) : a.name === "planner" ? (
                  <OutputExample title="실행 계획" type="data" content={"## 구현 계획\n\n1단계: DB 스키마 수정 (prisma/schema.prisma)\n2단계: API 엔드포인트 추가 (src/api/)\n3단계: 프론트엔드 폼 구현 (src/components/)\n4단계: 테스트 작성 및 실행\n\n예상 파일: 4개 수정, 2개 생성"} />
                ) : a.name === "architect" ? (
                  <OutputExample title="아키텍처 설계" type="data" content={"## 시스템 구조\n\n[Client] \u2192 [API Gateway] \u2192 [Auth Service]\n                          \u2192 [Content Service] \u2192 [DB]\n                          \u2192 [AI Service] \u2192 [Claude API]\n\n권장: 마이크로서비스 분리 대신 모듈러 모노리스"} />
                ) : a.name.includes("security") ? (
                  <OutputExample title="보안 점검 결과" type="action" content={"\uD83D\uDD34 Critical: SQL 인젝션 위험 (src/api/search.ts:23)\n\uD83D\uDFE1 Warning: XSS 가능성 (src/components/Comment.tsx:45)\n\uD83D\uDFE2 Pass: CSRF 토큰 검증 정상\n\uD83D\uDFE2 Pass: 인증 미들웨어 적용됨\n\n즉시 조치 필요: 1건"} />
                ) : a.name === "tdd-guide" ? (
                  <OutputExample title="TDD 결과" type="code" content={"\u2705 테스트 작성: 3개 (단위 2, 통합 1)\n\u2705 테스트 실행: 3/3 통과\n\u2705 커버리지: 87% (목표 80% 초과)\n\n생성된 파일:\n- tests/signup.test.ts\n- tests/signup.integration.test.ts"} />
                ) : (
                  <OutputExample title="작업 결과" type="code" content={"작업 완료:\n- 수정된 파일: 2개\n- 추가된 파일: 1개\n- 테스트: 통과\n\n변경 요약:\n  src/feature.ts \u2014 핵심 로직 구현\n  src/feature.test.ts \u2014 테스트 추가"} />
                )}
              </div>

              <div style={{ display: "flex", gap: 8, fontSize: 10, marginTop: 8 }}>
                <span style={{ color: mc }}>모델: {a.model}</span>
                <span style={{ color: "#52525b" }}>배치: {a.scope === "global" ? "글로벌" : a.scope === "plugin" ? "플러그인" : a.scopeLabel}</span>
              </div>
            </div>,
            mc
          );
        })
      )}

      {/* 스킬 */}
      {renderCategory("skills", "\u26A1", "스킬", `${skillList.length}개`, "#34d399",
        skillList.map(s => {
          const koName = SKILL_NAME_KO[s.id] || SKILL_NAME_KO[s.name] || s.name;
          const koDesc = SKILL_DESC_KO[s.id] || SKILL_DESC_KO[s.name] || s.description;
          return renderItem(`skill-${s.id}`, "\u26A1", koName, s.source === "user" ? "사용자" : "플러그인",
            <div>
              {/* 작동 원리 */}
              <div style={{ fontSize: 10, fontWeight: 600, color: "#71717a", marginBottom: 4 }}>작동 원리</div>
              <FlowDiagram steps={[
                { icon: "\uD83C\uDFAF", label: "트리거", sub: "키워드/명령 감지", color: "#1e293b", borderColor: "#334155", textColor: "#e2e8f0" },
                { icon: "\u26A1", label: koName, sub: "절차 로드", color: "#10b98115", borderColor: "#10b98144", textColor: "#34d399" },
                { icon: "\uD83D\uDCDD", label: "절차 실행", sub: "단계별 진행", color: "#1e293b", borderColor: "#334155", textColor: "#e2e8f0" },
                { icon: "\u2705", label: "결과 반환", sub: "구조화된 출력", color: "#16a34a15", borderColor: "#16a34a44", textColor: "#4ade80" },
              ]} />
              <div style={{ marginBottom: 6, color: "#d4d4d8", fontSize: 12 }}>{koDesc}</div>

              {/* 아웃풋 */}
              <div style={{ fontSize: 10, fontWeight: 600, color: "#71717a", marginBottom: 4, marginTop: 8 }}>출력 예시</div>
              {s.name.includes("brainstorm") ? (
                <OutputExample title="브레인스토밍 결과" type="data" content={"## 설계 제안\n\n접근법 A: REST API (권장)\n  장점: 단순, 캐싱 용이\n  단점: 실시간 불가\n\n접근법 B: WebSocket\n  장점: 실시간\n  단점: 상태 관리 복잡\n\n\u2192 접근법 A 권장 (현재 규모에 적합)"} />
              ) : s.name.includes("debug") ? (
                <OutputExample title="디버깅 결과" type="action" content={"## 근본 원인 분석\n\n증상: API 500 에러\n원인: DB 커넥션 풀 고갈\n근거: 로그에서 timeout 패턴 확인\n\n수정:\n1. 커넥션 풀 크기 10\u219225\n2. idle timeout 30초 추가\n3. 모니터링 로그 추가"} />
              ) : s.name.includes("plan") ? (
                <OutputExample title="구현 계획" type="data" content={"## 계획서\n\n목표: 사용자 인증 시스템\n예상 기간: 3단계\n\n1단계: DB 스키마 + 마이그레이션\n2단계: API 엔드포인트 (회원가입/로그인)\n3단계: 프론트엔드 폼 + 테스트"} />
              ) : (
                <OutputExample title="스킬 실행 결과" type="code" content={"스킬 절차 완료\n\n실행된 단계: 4/4\n생성된 산출물: 1개\n\n\u2192 다음 단계로 진행 가능"} />
              )}

              {s.content && (
                <details style={{ marginTop: 8 }}>
                  <summary style={{ cursor: "pointer", fontSize: 11, color: "#71717a" }}>{"\uD83D\uDCC4"} 전체 내용 보기</summary>
                  <pre style={{
                    marginTop: 6, padding: 10, borderRadius: 6,
                    background: "#09090b", border: "1px solid #27272a",
                    fontSize: 10, color: "#94a3b8", whiteSpace: "pre-wrap",
                    lineHeight: 1.5, maxHeight: 200, overflowY: "auto",
                    fontFamily: "'JetBrains Mono', monospace",
                  }}>{s.content.slice(0, 1000)}{s.content.length > 1000 ? "\n..." : ""}</pre>
                </details>
              )}
              <div style={{ fontSize: 10, color: "#52525b", marginTop: 4 }}>경로: {s.path?.replace(/^\/Users\/[^/]+\//, "~/")}</div>
            </div>,
            "#34d399"
          );
        })
      )}

      {/* 커넥터 (도구별) */}
      {renderCategory("connectors", "\uD83D\uDD17", "커넥터 도구", `${totalTools}개`, "#60a5fa",
        connectorList.map(c => {
          const meta = CONNECTOR_META[(c.name||c.id||"").toLowerCase()] || {};
          return renderItem(`conn-${c.id}`, meta.icon || "\uD83D\uDD17", c.name, `${(c.tools||[]).length}개 도구`,
            <div>
              {/* 작동 원리 */}
              <div style={{ fontSize: 10, fontWeight: 600, color: "#71717a", marginBottom: 4 }}>작동 원리</div>
              <FlowDiagram steps={[
                { icon: "\uD83D\uDCAC", label: "Claude 요청", sub: "도구 호출", color: "#1e293b", borderColor: "#334155", textColor: "#e2e8f0" },
                { icon: "\uD83D\uDD0C", label: "MCP 프로토콜", sub: "JSON-RPC", color: "#3b82f615", borderColor: "#3b82f644", textColor: "#60a5fa" },
                { icon: meta.icon || "\uD83D\uDD17", label: c.name, sub: "외부 API", color: (meta.color||"#60a5fa") + "15", borderColor: (meta.color||"#60a5fa") + "44", textColor: meta.color || "#60a5fa" },
                { icon: "\uD83D\uDCCA", label: "응답 데이터", sub: "JSON 반환", color: "#16a34a15", borderColor: "#16a34a44", textColor: "#4ade80" },
              ]} />

              <div style={{ fontSize: 10, fontWeight: 600, color: "#71717a", marginBottom: 4, marginTop: 8 }}>사용 가능 도구 ({(c.tools||[]).length}개)</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {(c.tools || []).map(t => (
                  <div key={t} style={{
                    padding: "4px 10px", borderRadius: 6,
                    background: "#60a5fa11", border: "1px solid #60a5fa22",
                    fontSize: 11, display: "flex", alignItems: "center", gap: 6,
                  }}>
                    <span style={{ color: "#60a5fa", fontWeight: 600 }}>{CONNECTOR_TOOL_KO[t] || t}</span>
                    <span style={{ color: "#52525b", fontFamily: "monospace", fontSize: 9 }}>{t}</span>
                  </div>
                ))}
              </div>

              {/* 아웃풋 예시 */}
              <div style={{ fontSize: 10, fontWeight: 600, color: "#71717a", marginBottom: 4, marginTop: 8 }}>출력 예시</div>
              {c.name === "Notion" ? (
                <OutputExample title="Notion 페이지 데이터" type="data" content={'{\n  "id": "abc-123",\n  "title": "주간 보고서",\n  "properties": {\n    "상태": "진행 중",\n    "담당자": "김수호"\n  },\n  "content": "## 이번 주 요약\\n..."\n}'} />
              ) : c.name === "Slack" ? (
                <OutputExample title="Slack 메시지 전송" type="action" content={"채널: #general\n메시지: \"주간 보고서가 업데이트되었습니다\"\n결과: \u2705 전송 완료\n\ntimestamp: 1712150400\nthread_ts: null"} />
              ) : c.name === "Gmail" ? (
                <OutputExample title="Gmail 메일 조회" type="data" content={"제목: [긴급] 클라이언트 미팅 일정 변경\n보낸이: client@example.com\n날짜: 2026-04-03\n\n본문 요약:\n- 미팅 4/5 \u2192 4/7로 변경\n- 장소: 강남역 위워크"} />
              ) : c.name === "Google Calendar" ? (
                <OutputExample title="일정 조회" type="data" content={"오늘 일정 (3건):\n\n09:00 - 10:00  팀 스탠드업\n14:00 - 15:00  클라이언트 미팅\n16:00 - 17:00  코드 리뷰\n\n빈 시간: 10:00-14:00, 15:00-16:00"} />
              ) : c.name === "Canva" ? (
                <OutputExample title="디자인 생성" type="action" content={"디자인 생성 완료:\n- 템플릿: Instagram Post\n- 크기: 1080x1080\n- URL: canva.com/design/xxx\n\n내보내기: PNG (고해상도)"} />
              ) : (
                <OutputExample title="API 응답" type="data" content={'{\n  "status": "success",\n  "data": { ... }\n}'} />
              )}
            </div>,
            meta.color || "#60a5fa"
          );
        })
      )}

      {/* 훅 + 권한 */}
      {renderCategory("hooks", "\uD83E\uDE9D", "훅 & 권한", `${hookList.length}개 훅 \u00B7 ${permAllow.length}개 허용`, "#fbbf24",
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#fbbf24", marginBottom: 8 }}>실행 훅</div>
          {hookList.map((h, i) => renderItem(`hook-${i}`, "\uD83E\uDE9D",
            `${h.event} [${h.matcher}]`, h.type,
            <div>
              <div style={{ fontSize: 10, fontWeight: 600, color: "#71717a", marginBottom: 4 }}>작동 원리</div>
              <FlowDiagram steps={[
                { icon: "\u26A1", label: h.event, sub: "이벤트 발생", color: "#fbbf2415", borderColor: "#fbbf2444", textColor: "#fbbf24" },
                { icon: "\uD83C\uDFAF", label: `매처: ${h.matcher}`, sub: "조건 검사", color: "#1e293b", borderColor: "#334155", textColor: "#e2e8f0" },
                { icon: "\u2699\uFE0F", label: "셸 실행", sub: h.type, color: "#1e293b", borderColor: "#334155", textColor: "#e2e8f0" },
                { icon: h.event === "PreToolUse" ? "\uD83D\uDEE1\uFE0F" : "\u2705",
                  label: h.event === "PreToolUse" ? "차단/허용" : "완료",
                  sub: h.event === "PreToolUse" ? "위험 명령 차단" : "후처리 완료",
                  color: h.event === "PreToolUse" ? "#ef444415" : "#16a34a15",
                  borderColor: h.event === "PreToolUse" ? "#ef444444" : "#16a34a44",
                  textColor: h.event === "PreToolUse" ? "#f87171" : "#4ade80" },
              ]} />

              <div style={{ fontSize: 10, fontWeight: 600, color: "#71717a", marginBottom: 4, marginTop: 8 }}>실행 명령</div>
              <pre style={{
                padding: 8, borderRadius: 6,
                background: "#09090b", border: "1px solid #27272a",
                fontSize: 10, color: "#a3e635", whiteSpace: "pre-wrap",
                fontFamily: "'JetBrains Mono', monospace", lineHeight: 1.4,
              }}>{h.command}</pre>
              {h.timeout && <div style={{ fontSize: 10, color: "#52525b", marginTop: 4 }}>타임아웃: {h.timeout}초</div>}

              <div style={{ fontSize: 10, fontWeight: 600, color: "#71717a", marginBottom: 4, marginTop: 8 }}>출력 예시</div>
              {h.event === "PreToolUse" ? (
                <OutputExample title="안전 검사 결과" type="action" content={"입력: rm -rf /important-data\n결과: \uD83D\uDEAB BLOCKED\n사유: 파괴적 명령 감지\n\n입력: npm test\n결과: \u2705 ALLOWED"} />
              ) : (
                <OutputExample title="동기화 결과" type="action" content={"백업 생성: /tmp/claude-projects.tar.gz\n동기화 대상: ~/.claude/projects/\n업로드: \u2705 완료\n통계 캐시: \u2705 전송"} />
              )}
            </div>,
            "#fbbf24"
          ))}

          <div style={{ fontSize: 12, fontWeight: 600, color: "#4ade80", marginTop: 16, marginBottom: 8 }}>허용 권한 ({permAllow.length}개)</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            {permAllow.map((p, i) => (
              <span key={i} style={{
                padding: "3px 8px", borderRadius: 4,
                background: "#16a34a11", border: "1px solid #16a34a22",
                color: "#4ade80", fontSize: 10, fontFamily: "monospace",
              }}>{p}</span>
            ))}
          </div>

          {permDeny.length > 0 && (
            <>
              <div style={{ fontSize: 12, fontWeight: 600, color: "#f87171", marginTop: 12, marginBottom: 8 }}>거부 권한 ({permDeny.length}개)</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {permDeny.map((p, i) => (
                  <span key={i} style={{
                    padding: "3px 8px", borderRadius: 4,
                    background: "#ef444411", border: "1px solid #ef444422",
                    color: "#f87171", fontSize: 10, fontFamily: "monospace",
                  }}>{p}</span>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* 플러그인 */}
      {renderCategory("plugins", "\uD83D\uDD0C", "플러그인", `${pluginList.length}개`, "#f472b6",
        pluginList.map(p => {
          const pluginIcon = p.name === "telegram" ? "\uD83D\uDCEC" : p.name === "superpowers" ? "\u26A1" : "\uD83D\uDD0C";
          const pluginSkills = skillList.filter(s => s.source === "plugin");
          const pluginAgents = agentList.filter(a => a.scope === "plugin");
          return renderItem(`plugin-${p.id}`, pluginIcon, p.name, p.version ? `v${p.version}` : "플러그인",
            <div>
              <div style={{ fontSize: 10, fontWeight: 600, color: "#71717a", marginBottom: 4 }}>작동 원리</div>
              <FlowDiagram steps={[
                { icon: "\uD83D\uDCE6", label: "플러그인 설치", sub: "마켓플레이스", color: "#1e293b", borderColor: "#334155", textColor: "#e2e8f0" },
                { icon: "\uD83D\uDD0C", label: p.name, sub: p.version ? `v${p.version}` : "\uC124\uCE58\uB428", color: "#f472b615", borderColor: "#f472b644", textColor: "#f472b6" },
                { icon: "\u26A1", label: "기능 활성화", sub: "스킬+에이전트+MCP", color: "#1e293b", borderColor: "#334155", textColor: "#e2e8f0" },
                { icon: "\u2705", label: "사용 가능", sub: p.scope === "user" ? "전역" : "프로젝트", color: "#16a34a15", borderColor: "#16a34a44", textColor: "#4ade80" },
              ]} />

              <div style={{ fontSize: 11, color: "#d4d4d8", marginTop: 8, marginBottom: 4 }}>
                마켓: {p.id.split("@")[1] || "unknown"} {"\u00B7"} 범위: {p.scope === "user" ? "전역" : "프로젝트"}
              </div>

              {/* 아웃풋 */}
              <div style={{ fontSize: 10, fontWeight: 600, color: "#71717a", marginBottom: 4, marginTop: 8 }}>제공 기능</div>
              {p.name.includes("superpowers") ? (
                <OutputExample title="Superpowers 제공 내용" type="data" content={`스킬 ${pluginSkills.length}개:\n  brainstorming, writing-plans, executing-plans,\n  test-driven-development, systematic-debugging,\n  code-review, verification, git-worktrees...\n\n에이전트 ${pluginAgents.length}개:\n  code-reviewer (inherit)\n\n주요 기능:\n  \u2705 브레인스토밍 \u2192 계획 \u2192 구현 \u2192 리뷰 워크플로우\n  \u2705 TDD 강제 적용\n  \u2705 병렬 에이전트 배치`} />
              ) : p.name.includes("telegram") ? (
                <OutputExample title="Telegram 제공 내용" type="data" content={"스킬 2개:\n  access \u2014 채널 접근 권한 관리\n  configure \u2014 봇 토큰/정책 설정\n\nMCP 도구:\n  reply \u2014 메시지 답장\n  react \u2014 이모지 반응\n  edit_message \u2014 메시지 수정\n\n채널 기능:\n  \u2705 실시간 메시지 수신\n  \u2705 자동 응답 설정"} />
              ) : (
                <OutputExample title="플러그인 기능" type="data" content={`설치 경로: ${(p.installPath||"").replace(/^\/Users\/[^/]+\//,"~/")}\n설치일: ${p.installedAt ? new Date(p.installedAt).toLocaleDateString("ko-KR") : "알 수 없음"}`} />
              )}
            </div>,
            "#f472b6"
          );
        })
      )}
    </div>
  );
}

/* ──────────────────── 플러그인 패널 ──────────────────────────── */
function PluginsPanel({ data, settings }) {
  if (!data) return <Loader />;

  // installed_plugins.json: { version, plugins: { "name@market": [{ scope, installPath, version, ... }] } }
  const enabledPlugins = settings?.enabledPlugins || {};

  let items = [];
  if (data?.plugins && typeof data.plugins === "object") {
    items = Object.entries(data.plugins).map(([key, installs]) => {
      const latest = Array.isArray(installs) ? installs[installs.length - 1] : installs;
      // "telegram@claude-plugins-official" → 이름 파싱
      const [pluginName, marketplace] = key.split("@");
      // enabledPlugins 필드가 없으면(=설치 포맷) 설치됨으로 간주
      const enabled = Object.keys(enabledPlugins).length > 0 ? enabledPlugins[key] === true : true;
      return {
        id: key,
        name: pluginName,
        marketplace: marketplace || "",
        enabled,
        ...latest,
      };
    });
  } else if (Array.isArray(data)) {
    items = data.map(p => ({ ...p, enabled: true }));
  }

  if (items.length === 0) {
    return (
      <div style={S.card}>
        <div style={{ color: "#71717a", textAlign: "center", padding: 40 }}>
          설치된 플러그인이 없습니다.
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ ...S.cardTitle, marginBottom: 16 }}>플러그인 ({items.length})</div>
      {items.map((p, i) => (
        <div key={p.id} style={S.pluginCard}>
          <div style={S.spaceBetween}>
            <div style={S.row}>
              <span style={{ fontSize: 22 }}>{p.name === "telegram" ? "📬" : p.name === "superpowers" ? "⚡" : "🔌"}</span>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600 }}>{p.name}</div>
                <div style={{ fontSize: 11, color: "#52525b", marginTop: 2 }}>
                  {p.marketplace}
                </div>
              </div>
            </div>
            <div style={S.row}>
              {p.version && <span style={S.badge("#3b82f622", "#60a5fa")}>v{p.version}</span>}
              {p.scope && <span style={S.badge("#a78bfa22", "#a78bfa")}>{p.scope === "user" ? "전역" : "프로젝트"}</span>}
              <span style={S.badge(
                p.enabled ? "#16a34a33" : "#ef444433",
                p.enabled ? "#4ade80" : "#f87171"
              )}>
                {p.enabled ? "✓ 설치됨" : "비활성"}
              </span>
            </div>
          </div>
          {p.installPath && (
            <div style={{ ...S.row, marginTop: 8 }}>
              <span style={{ fontSize: 11, color: "#52525b", fontFamily: "monospace" }}>
                {p.installPath.replace(/^\/Users\/[^/]+\//, "~/")}
              </span>
              <button style={S.btnFolder} onClick={() => openFolder(p.installPath)}>📂</button>
            </div>
          )}
          <div style={{ display: "flex", gap: 12, marginTop: 8, fontSize: 11, color: "#71717a" }}>
            {p.installedAt && <span>설치: {new Date(p.installedAt).toLocaleDateString("ko-KR")}</span>}
            {p.lastUpdated && <span>업데이트: {new Date(p.lastUpdated).toLocaleDateString("ko-KR")}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ──────────────────── 설정 패널 ──────────────────────────────── */
function SettingsPanel({ data, reload, toast }) {
  const [text, setText] = useState("");
  const [parseError, setParseError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // 파일 정리 state
  const [cleanupData, setCleanupData] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [selectedCleanup, setSelectedCleanup] = useState(new Set());
  const [showAllCleanup, setShowAllCleanup] = useState({});

  useEffect(() => {
    if (data !== null && data !== undefined) {
      setText(JSON.stringify(data, null, 2));
      setParseError(null);
    }
  }, [data]);

  const handleChange = (e) => {
    const val = e.target.value;
    setText(val);
    try {
      JSON.parse(val);
      setParseError(null);
    } catch (err) {
      setParseError(err.message);
    }
  };

  const requestSave = () => {
    if (parseError) {
      toast("JSON 형식이 올바르지 않습니다.", "error");
      return;
    }
    setShowConfirm(true);
  };

  const doSave = async () => {
    setShowConfirm(false);
    setSaving(true);
    try {
      const parsed = JSON.parse(text);
      const res = await fetch(API + "/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      if (!res.ok) throw new Error(res.statusText);
      toast("설정이 저장되었습니다. 기존 설정은 자동 백업되었습니다.", "success");
      reload();
    } catch (e) {
      toast("저장 실패: " + e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // 파일 정리 함수들
  const scanCleanup = async () => {
    setScanning(true);
    try {
      const res = await fetch(API + "/api/cleanup/scan");
      const data = await res.json();
      setCleanupData(data);
      // 안전한 항목만 기본 선택
      setSelectedCleanup(new Set(data.items.filter(i => i.safe).map(i => i.path)));
    } catch { }
    finally { setScanning(false); }
  };

  const toggleCleanup = (p) => {
    setSelectedCleanup(prev => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p); else next.add(p);
      return next;
    });
  };
  const selectAll = () => setSelectedCleanup(new Set((cleanupData?.items || []).map(i => i.path)));
  const selectNone = () => setSelectedCleanup(new Set());

  const groupedCleanup = {};
  (cleanupData?.items || []).forEach(item => {
    if (!groupedCleanup[item.category]) groupedCleanup[item.category] = [];
    groupedCleanup[item.category].push(item);
  });

  const deleteSelected = async () => {
    if (selectedCleanup.size === 0) return;
    try {
      const res = await fetch(API + "/api/cleanup/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paths: [...selectedCleanup] }),
      });
      const data = await res.json();
      toast(`${data.deleted}개 파일 삭제 완료${data.failed ? ` (${data.failed}개 실패)` : ""}`, "success");
      scanCleanup(); // 재스캔
    } catch (e) {
      toast("삭제 실패: " + e.message, "error");
    }
  };

  if (data === null || data === undefined) return <Loader />;

  return (
    <div>
      <div style={{ ...S.spaceBetween, marginBottom: 16 }}>
        <div style={S.cardTitle}>settings.json</div>
        <button style={S.btnPrimary} onClick={requestSave} disabled={saving || !!parseError}>
          {saving ? "저장 중..." : "저장"}
        </button>
      </div>

      {/* 설정 요약 카드 */}
      {data && (
        <div style={{ ...S.card, marginBottom: 12, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 }}>
          {/* API 키 */}
          <div style={{ padding: "8px 12px", borderRadius: 8, background: "#09090b", border: "1px solid #27272a" }}>
            <div style={{ fontSize: 10, color: "#71717a", marginBottom: 4 }}>API 키</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: data.apiKey ? "#4ade80" : "#f87171" }}>
              {data.apiKey ? "✓ 설정됨" : "✗ 없음"}
            </div>
          </div>
          {/* 권한 */}
          {(data.permissions?.allow?.length || data.permissions?.deny?.length) ? (
            <div style={{ padding: "8px 12px", borderRadius: 8, background: "#09090b", border: "1px solid #27272a" }}>
              <div style={{ fontSize: 10, color: "#71717a", marginBottom: 4 }}>권한</div>
              <div style={{ fontSize: 12, display: "flex", gap: 8 }}>
                {data.permissions?.allow?.length > 0 && (
                  <span style={{ color: "#4ade80" }}>허용 {data.permissions.allow.length}개</span>
                )}
                {data.permissions?.deny?.length > 0 && (
                  <span style={{ color: "#f87171" }}>거부 {data.permissions.deny.length}개</span>
                )}
              </div>
            </div>
          ) : null}
          {/* MCP 서버 */}
          {data.mcpServers && Object.keys(data.mcpServers).length > 0 && (
            <div style={{ padding: "8px 12px", borderRadius: 8, background: "#09090b", border: "1px solid #27272a" }}>
              <div style={{ fontSize: 10, color: "#71717a", marginBottom: 4 }}>MCP 서버</div>
              <div style={{ fontSize: 12, color: "#a78bfa", fontWeight: 600 }}>{Object.keys(data.mcpServers).length}개</div>
              <div style={{ fontSize: 10, color: "#52525b", marginTop: 2 }}>
                {Object.keys(data.mcpServers).slice(0, 3).join(", ")}
                {Object.keys(data.mcpServers).length > 3 ? " ..." : ""}
              </div>
            </div>
          )}
          {/* 기타 설정 키 */}
          {(() => {
            const knownKeys = new Set(["apiKey", "permissions", "mcpServers", "hooks", "enabledPlugins"]);
            const otherKeys = Object.keys(data).filter(k => !knownKeys.has(k));
            return otherKeys.length > 0 ? (
              <div style={{ padding: "8px 12px", borderRadius: 8, background: "#09090b", border: "1px solid #27272a" }}>
                <div style={{ fontSize: 10, color: "#71717a", marginBottom: 4 }}>기타 설정</div>
                <div style={{ fontSize: 10, color: "#a1a1aa", lineHeight: 1.7 }}>
                  {otherKeys.slice(0, 5).map(k => <div key={k}>• {k}</div>)}
                  {otherKeys.length > 5 && <div style={{ color: "#52525b" }}>외 {otherKeys.length - 5}개</div>}
                </div>
              </div>
            ) : null;
          })()}
        </div>
      )}

      <div style={S.card}>
        <textarea
          style={S.settingsEditor(!!parseError)}
          value={text}
          onChange={handleChange}
          spellCheck={false}
        />
        {parseError && <div style={S.errorText}>JSON 파싱 에러: {parseError}</div>}
      </div>

      {/* 파일 정리 */}
      <div style={{ marginTop: 28 }}>
        <div style={S.spaceBetween}>
          <div style={S.cardTitle}>파일 정리</div>
          <button style={S.btnSecondary} onClick={scanCleanup} disabled={scanning}>
            {scanning ? "스캔 중..." : "스캔 시작"}
          </button>
        </div>
        <div style={{ fontSize: 13, color: "#71717a", marginTop: 4, marginBottom: 12 }}>
          ~/.claude/ 내 오래된 백업, 캐시, 디버그 로그 등 불필요한 파일을 정리합니다
        </div>

        {cleanupData && (
          <div style={S.card}>
            <div style={S.spaceBetween}>
              <div style={{ fontSize: 13 }}>
                <span style={{ color: "#fbbf24", fontWeight: 600 }}>{cleanupData.safeCount}</span>
                <span style={{ color: "#71717a" }}>개 정리 가능 / 총 {cleanupData.totalCount}개 항목</span>
                <span style={{ color: "#52525b", marginLeft: 8 }}>
                  ({(cleanupData.totalSize / 1024 / 1024).toFixed(1)} MB)
                </span>
              </div>
              <div style={S.row}>
                <button style={S.btnSmall} onClick={selectAll}>전체 선택</button>
                <button style={S.btnSmall} onClick={selectNone}>선택 해제</button>
                <button
                  style={{ ...S.btnDanger, padding: "6px 14px" }}
                  onClick={deleteSelected}
                  disabled={selectedCleanup.size === 0}
                >
                  선택 삭제 ({selectedCleanup.size}개)
                </button>
              </div>
            </div>

            {/* 카테고리별 그룹 */}
            {Object.entries(groupedCleanup).map(([cat, items]) => (
              <div key={cat} style={{ marginTop: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#a1a1aa", marginBottom: 6 }}>
                  {cat} ({items.length}개)
                </div>
                {items.slice(0, showAllCleanup[cat] ? items.length : 5).map((item) => (
                  <div key={item.path} style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "6px 10px", borderRadius: 6, marginBottom: 2,
                    background: selectedCleanup.has(item.path) ? "#a78bfa11" : "transparent",
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                  onClick={() => toggleCleanup(item.path)}
                  >
                    <div style={{
                      width: 16, height: 16, borderRadius: 4, flexShrink: 0,
                      border: selectedCleanup.has(item.path) ? "none" : "2px solid #3f3f46",
                      background: selectedCleanup.has(item.path) ? "#a78bfa" : "transparent",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      color: "#09090b", fontSize: 10, fontWeight: 700,
                    }}>
                      {selectedCleanup.has(item.path) && "\u2713"}
                    </div>
                    <span style={{ flex: 1, color: "#a1a1aa", fontFamily: "monospace", fontSize: 11 }}>
                      {item.name}
                    </span>
                    <span style={{ color: "#52525b", fontSize: 10 }}>{item.ageDays}일 전</span>
                    <span style={{ color: "#52525b", fontSize: 10 }}>
                      {item.size > 0 ? `${(item.size / 1024).toFixed(0)} KB` : ""}
                    </span>
                  </div>
                ))}
                {items.length > 5 && !showAllCleanup[cat] && (
                  <button
                    style={{ ...S.btnSmall, marginTop: 4 }}
                    onClick={() => setShowAllCleanup(prev => ({ ...prev, [cat]: true }))}
                  >
                    + {items.length - 5}개 더 보기
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        show={showConfirm}
        message="설정을 변경하시겠습니까? 기존 설정은 자동 백업됩니다."
        onConfirm={doSave}
        onCancel={() => setShowConfirm(false)}
      />
    </div>
  );
}

/* ──────────────────── 가이드 패널 ────────────────────────────── */
const TEMPLATES = [
  {
    id: "basic-project",
    name: "기본 프로젝트 계약",
    desc: "명령어, 안전 규칙, 스타일 가이드가 포함된 기본 CLAUDE.md",
    icon: "📋",
    preview: "# 프로젝트 계약\n## 명령어\n- dev / test / lint / build\n## 안전 규칙\n- .env 수정 금지\n- 파일 삭제 전 확인",
  },
  {
    id: "cowork-global",
    name: "Cowork 글로벌 지침",
    desc: "ABOUT-ME 읽기, 템플릿 따르기, 출력 규칙 등 Cowork 전용 지침",
    icon: "🌐",
    preview: "# 글로벌 지침\n매 작업 전:\n- ABOUT-ME 먼저 읽기\n- 템플릿 구조 따르기\n출력 규칙:\n- CLAUDE-OUTPUTS/에 저장",
  },
  {
    id: "developer",
    name: "개발자 워크스페이스",
    desc: "코드 규칙, 테스트, TypeScript strict 등 개발 중심 설정",
    icon: "💻",
    preview: "# 개발자 워크스페이스\n## 명령어 / 안전 규칙 / 코드 규칙\n- TypeScript strict 모드\n- 새 기능에 테스트 추가",
  },
  {
    id: "safety-rules",
    name: "안전 규칙",
    desc: "파일, Git, 실행 안전장치 모음. 다른 템플릿과 함께 사용 추천",
    icon: "🛡️",
    preview: "# 안전 규칙\n## 파일 / Git / 실행 안전\n- force push 금지\n- rm -rf 금지\n- API 호출 전 확인",
  },
  {
    id: "tdd-workflow",
    name: "TDD 워크플로우",
    desc: "테스트 주도 개발 원칙, 커버리지 기준, 실패 테스트 먼저 작성 규칙",
    icon: "🧪",
    preview: "# TDD 워크플로우\n## 원칙\n- 테스트 먼저, 코드 나중\n- 레드 → 그린 → 리팩터\n## 커버리지\n- 핵심 로직 80% 이상\n- 엣지 케이스 반드시 포함",
  },
  {
    id: "security-hardening",
    name: "보안 강화",
    desc: "비밀키 관리, OWASP Top 10, 입력 검증, 의존성 스캔 가이드",
    icon: "🔒",
    preview: "# 보안 강화\n## 비밀키\n- .env 파일 절대 커밋 금지\n- 환경변수로만 관리\n## OWASP\n- SQL 인젝션 방어\n- XSS 방어 (출력 이스케이프)\n## 의존성\n- npm audit 주기적 실행",
  },
  {
    id: "frontend-react",
    name: "React 프론트엔드",
    desc: "React/Next.js 컴포넌트 규칙, 상태 관리, 성능 최적화 가이드",
    icon: "⚛️",
    preview: "# React 프론트엔드\n## 컴포넌트\n- 한 파일 한 컴포넌트\n- Props 타입 명시\n## 상태 관리\n- 전역 상태는 최소화\n- 서버 상태는 React Query\n## 성능\n- useMemo/useCallback 과용 금지",
  },
  {
    id: "api-design",
    name: "REST API 설계",
    desc: "엔드포인트 명명 규칙, HTTP 메서드, 응답 포맷, 에러 처리 표준",
    icon: "🔌",
    preview: "# REST API 설계\n## 엔드포인트\n- 명사 복수형: /users, /posts\n- 동사 금지: /getUser ❌\n## 응답 포맷\n- { data, error, meta } 구조\n## 에러 코드\n- 4xx: 클라이언트 오류\n- 5xx: 서버 오류",
  },
  {
    id: "multi-agent",
    name: "멀티 에이전트",
    desc: "서브에이전트 오케스트레이션, 병렬 실행, 에이전트 간 통신 규칙",
    icon: "🤖",
    preview: "# 멀티 에이전트\n## 오케스트레이션\n- 독립 작업은 병렬 실행\n- 의존 작업은 순차 실행\n## 에이전트 설계\n- 단일 책임 원칙\n- 명확한 입출력 명세\n## 컨텍스트\n- 불필요한 컨텍스트 최소화",
  },
  {
    id: "vibe-starter",
    name: "바이브코딩 입문",
    desc: "기술 용어 없이 자연어로 개발하는 바이브코딩 초보자용 기본 규칙",
    icon: "🌱",
    preview: "# 바이브코딩 입문\n## 기본 약속\n- 한 번에 하나씩 천천히\n- 잘 모르면 쉽게 설명해 달라고 하기\n## 안전 규칙\n- 파일 삭제 전에 꼭 물어보기\n- 중요한 변경 전에 확인\n## 소통\n- 무엇을 만들고 싶은지 자연어로 설명",
  },
];

const ROADMAP = [
  {
    day: 1,
    title: "폴더와 파일 4개만 만든다",
    items: [
      "ABOUT-ME/about-me.md 생성",
      "ABOUT-ME/working-rules.md 생성",
      "TEMPLATES/weekly-brief-template.md 생성",
      "PROJECTS/test-project/brief.md 생성",
    ],
  },
  {
    day: 2,
    title: "작은 과제를 한 번 맡겨 본다",
    items: [
      "간단한 문서 정리 또는 브리프 작성 과제 실행",
      "결과물이 CLAUDE-OUTPUTS에 저장되는지 확인",
    ],
  },
  {
    day: 3,
    title: "working-rules.md를 수정한다",
    items: [
      "첫 실행 결과 기반으로 규칙 추가/수정",
      "불확실한 내용 처리 규칙 추가",
      "프롬프트 패턴 개선",
    ],
  },
  {
    day: 4,
    title: "템플릿을 고친다",
    items: [
      "실제 작업에서 빠진 섹션 추가",
      "불필요한 섹션 제거",
      "템플릿 형식을 실무에 맞게 조정",
    ],
  },
  {
    day: 5,
    title: "프로젝트를 실제 업무 기준으로 나눈다",
    items: [
      "PROJECTS/ 아래 실제 프로젝트 폴더 생성",
      "각 프로젝트에 brief.md 작성",
      "raw-materials/ 와 references/ 하위 폴더 구성",
    ],
  },
  {
    day: 6,
    title: "output 파일 규칙을 정한다",
    items: [
      "CLAUDE-OUTPUTS/ 파일 명명 규칙 결정",
      "프로젝트별 하위 폴더 규칙 정리",
      "버전 관리 방식 결정 (v1, v2 또는 날짜)",
    ],
  },
  {
    day: 7,
    title: "반복 작업 하나를 예약 작업으로 올린다",
    items: [
      "주간 경쟁사 브리프 또는 회의 정리 등 선정",
      "Claude Desktop 또는 Claude Code에서 설정",
      "첫 자동 실행 결과 확인",
    ],
  },
];

const QUICK_START = {
  cowork: {
    title: "Cowork 30분 온보딩",
    items: [
      { text: "Cowork 전용 폴더 만들기 (ABOUT-ME/, PROJECTS/, TEMPLATES/, CLAUDE-OUTPUTS/)", done: false },
      { text: "최소 파일 3개 만들기 (about-me.md, working-rules.md, brief.md)", done: false },
      { text: "템플릿 하나 만들기 (weekly-brief-template.md)", done: false },
      { text: "글로벌 지침 넣기 (CLAUDE.md에 기본 규칙)", done: false },
      { text: "작은 과제 하나 실행해보기", done: false },
    ],
  },
  claudeCode: {
    title: "Claude Code 30분 온보딩",
    items: [
      { text: "최소 CLAUDE.md 만들기 (명령어, 안전 규칙)", done: false },
      { text: "최소 권한 경계 설정 (settings.json)", done: false },
      { text: "작은 버그 하나 고르기", done: false },
      { text: "코드 읽기 → 원인 가설 → 수정 → 테스트 순서로 진행", done: false },
      { text: "구현 후 test/lint/build 결과 확인", done: false },
    ],
  },
};

const COWORK_STRUCTURE_PREVIEW = `CLAUDE-COWORK/
├── ABOUT-ME/
│   ├── about-me.md      ← 자기소개 & 작업 스타일
│   └── working-rules.md ← Claude 작업 규칙
├── PROJECTS/             ← 프로젝트별 브리프
├── TEMPLATES/            ← 반복 작업 템플릿
│   └── weekly-brief-template.md
└── CLAUDE-OUTPUTS/       ← 결과물 저장소`;

function GuidePanel({ toast, settingsReload, claudeMdReload }) {
  // 섹션 A: 템플릿 적용
  const applyTemplate = async (templateId) => {
    try {
      const res = await fetch(API + "/api/apply-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template: templateId }),
      });
      if (!res.ok) throw new Error(res.statusText);
      toast("템플릿이 CLAUDE.md에 적용되었습니다.", "success");
      claudeMdReload();
    } catch (e) {
      toast("템플릿 적용 실패: " + e.message, "error");
    }
  };

  // 섹션 B: Cowork 구조 생성
  const [createdFiles, setCreatedFiles] = useState(null);
  const [creatingStructure, setCreatingStructure] = useState(false);

  const createStructure = async () => {
    setCreatingStructure(true);
    try {
      const res = await fetch(API + "/api/create-cowork-structure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error(res.statusText);
      const result = await res.json();
      setCreatedFiles(result.files || []);
      toast("Cowork 폴더 구조가 생성되었습니다.", "success");
    } catch (e) {
      toast("구조 생성 실패: " + e.message, "error");
    } finally {
      setCreatingStructure(false);
    }
  };

  // 섹션 C: 추천 설정 프로필
  const [profiles, setProfiles] = useState([]);
  const [profilesLoading, setProfilesLoading] = useState(true);
  const [showProfileConfirm, setShowProfileConfirm] = useState(null);

  useEffect(() => {
    fetch(API + "/api/guide/recommended-settings")
      .then((r) => { if (!r.ok) throw new Error(r.statusText); return r.json(); })
      .then((data) => setProfiles(data.profiles || data))
      .catch(() => setProfiles([]))
      .finally(() => setProfilesLoading(false));
  }, []);

  const applyProfile = async (profile) => {
    setShowProfileConfirm(null);
    try {
      const res = await fetch(API + "/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile.settings),
      });
      if (!res.ok) throw new Error(res.statusText);
      toast("설정 프로필이 적용되었습니다. 기존 설정은 자동 백업되었습니다.", "success");
      settingsReload();
    } catch (e) {
      toast("프로필 적용 실패: " + e.message, "error");
    }
  };

  // 섹션 D: 체크리스트 (localStorage)
  const STORAGE_KEY = "claude-guide-checklist";
  const loadChecklist = () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  };
  const [checklist, setChecklist] = useState(loadChecklist);
  const [openDays, setOpenDays] = useState({});
  const [openQuickStart, setOpenQuickStart] = useState({ cowork: false, claudeCode: false });

  const toggleCheck = (key) => {
    setChecklist((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const toggleDay = (day) => {
    setOpenDays((prev) => ({ ...prev, [day]: !prev[day] }));
  };

  const toggleQuickStart = (key) => {
    setOpenQuickStart((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // 진행률 계산
  const allRoadmapItems = ROADMAP.reduce((arr, d) => [...arr, ...d.items.map((item, i) => `day${d.day}-${i}`)], []);
  const allQuickItems = Object.entries(QUICK_START).reduce(
    (arr, [key, sec]) => [...arr, ...sec.items.map((_, i) => `qs-${key}-${i}`)], []
  );
  const allItems = [...allRoadmapItems, ...allQuickItems];
  const checkedCount = allItems.filter((k) => checklist[k]).length;
  const totalCount = allItems.length;
  const progressPct = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;

  return (
    <div>
      {/* 진행률 */}
      <div style={{ ...S.card, marginBottom: 24 }}>
        <div style={S.spaceBetween}>
          <div style={{ fontSize: 15, fontWeight: 600 }}>전체 진행률</div>
          <div style={{ fontSize: 14, color: "#a78bfa", fontWeight: 600 }}>{progressPct}%</div>
        </div>
        <div style={{ ...S.progressBar, marginTop: 12 }}>
          <div style={S.progressFill(progressPct)} />
        </div>
        <div style={{ fontSize: 12, color: "#71717a" }}>
          {checkedCount} / {totalCount} 항목 완료
        </div>
      </div>

      {/* 섹션 A: CLAUDE.md 템플릿 생성기 */}
      <div style={S.guideSection}>
        <div style={S.guideSectionTitle}>CLAUDE.md 템플릿 생성기</div>
        <div style={S.guideSectionDesc}>
          프로젝트에 맞는 CLAUDE.md 템플릿을 선택하여 빠르게 시작하세요. 적용 시 기존 CLAUDE.md에 추가됩니다.
        </div>
        <div style={S.guideGrid}>
          {TEMPLATES.map((t) => (
            <div key={t.id} style={S.guideCard}>
              <div style={S.row}>
                <span style={{ fontSize: 28 }}>{t.icon}</span>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>{t.name}</div>
                  <div style={{ fontSize: 12, color: "#a1a1aa", marginTop: 2 }}>{t.desc}</div>
                </div>
              </div>
              <pre style={S.templatePreview}>{t.preview}</pre>
              <button style={S.btnPrimary} onClick={() => applyTemplate(t.id)}>
                CLAUDE.md에 적용
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 섹션 B: Cowork 폴더 구조 생성 */}
      <div style={S.guideSection}>
        <div style={S.guideSectionTitle}>Cowork 폴더 구조 생성</div>
        <div style={S.guideSectionDesc}>
          추천 폴더 구조를 한 번에 생성합니다. ABOUT-ME, PROJECTS, TEMPLATES, CLAUDE-OUTPUTS 폴더와 기본 파일이 포함됩니다.
        </div>
        <pre style={S.structurePreview}>{COWORK_STRUCTURE_PREVIEW}</pre>
        <div style={{ marginTop: 16 }}>
          <button
            style={S.btnPrimary}
            onClick={createStructure}
            disabled={creatingStructure}
          >
            {creatingStructure ? "생성 중..." : "구조 생성"}
          </button>
        </div>
        {createdFiles && createdFiles.length > 0 && (
          <div style={{ ...S.card, marginTop: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>생성된 파일 목록</div>
            {createdFiles.map((f, i) => (
              <div key={i} style={{
                fontSize: 12, color: "#a3e635", fontFamily: "'JetBrains Mono', monospace",
                padding: "4px 0",
              }}>
                {f}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 섹션 C: 추천 설정 프로필 */}
      <div style={S.guideSection}>
        <div style={S.guideSectionTitle}>추천 설정 프로필</div>
        <div style={S.guideSectionDesc}>
          사용 목적에 맞는 settings.json 프로필을 선택하면 즉시 적용됩니다. 기존 설정은 자동 백업됩니다.
        </div>
        {profilesLoading ? (
          <Loader />
        ) : profiles.length === 0 ? (
          <div style={{ ...S.card, textAlign: "center", color: "#71717a", padding: 32 }}>
            추천 프로필이 없습니다.
          </div>
        ) : (
          profiles.map((p, i) => (
            <div key={p.id || i} style={S.profileCard}>
              <div style={S.spaceBetween}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>{p.name}</div>
                  {(p.description || p.desc) && <div style={{ fontSize: 12, color: "#a1a1aa", marginTop: 4 }}>{p.description || p.desc}</div>}
                </div>
                <button style={S.btnPrimary} onClick={() => setShowProfileConfirm(p)}>
                  이 설정 적용
                </button>
              </div>
              {p.settings && (
                <pre style={{
                  ...S.templatePreview, marginTop: 12, maxHeight: 160,
                }}>
                  {JSON.stringify(p.settings, null, 2)}
                </pre>
              )}
            </div>
          ))
        )}
      </div>

      {/* 섹션 D: 7일 세팅 로드맵 + 온보딩 체크리스트 */}
      <div style={S.guideSection}>
        <div style={S.guideSectionTitle}>7일 세팅 로드맵</div>
        <div style={S.guideSectionDesc}>
          하루에 하나씩, 7일간 워크스페이스를 완성하세요. 체크리스트 상태는 자동 저장됩니다.
        </div>

        {ROADMAP.map((day) => {
          const dayOpen = openDays[day.day];
          const dayItems = day.items.map((_, i) => `day${day.day}-${i}`);
          const dayChecked = dayItems.filter((k) => checklist[k]).length;
          const dayDone = dayChecked === day.items.length;
          return (
            <div key={day.day} style={{ ...S.card, padding: 0, overflow: "hidden", marginBottom: 8 }}>
              <div
                style={{
                  ...S.sectionHeader(dayOpen),
                  background: dayDone ? "#16a34a22" : "#27272a55",
                }}
                onClick={() => toggleDay(day.day)}
              >
                <div style={S.row}>
                  <span style={{ fontSize: 12, color: "#71717a" }}>
                    {dayOpen ? "▼" : "▶"}
                  </span>
                  <span style={{
                    fontSize: 13, fontWeight: 700,
                    color: dayDone ? "#4ade80" : "#a78bfa",
                  }}>
                    {day.day}일차
                  </span>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{day.title}</span>
                </div>
                <span style={{ fontSize: 12, color: "#71717a" }}>
                  {dayChecked}/{day.items.length}
                </span>
              </div>
              {dayOpen && (
                <div style={{ padding: "12px 18px 18px" }}>
                  {day.items.map((item, i) => {
                    const key = `day${day.day}-${i}`;
                    const checked = !!checklist[key];
                    return (
                      <div
                        key={key}
                        style={S.checkItem}
                        onClick={() => toggleCheck(key)}
                      >
                        <div style={S.checkBox(checked)}>
                          {checked && "✓"}
                        </div>
                        <span style={{
                          textDecoration: checked ? "line-through" : "none",
                          color: checked ? "#71717a" : "#d4d4d8",
                        }}>
                          {item}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* 퀵 스타트 체크리스트 */}
        <div style={{ ...S.guideSectionTitle, marginTop: 32 }}>30분 온보딩 체크리스트</div>
        {Object.entries(QUICK_START).map(([key, section]) => {
          const qsOpen = openQuickStart[key];
          const qsItems = section.items.map((_, i) => `qs-${key}-${i}`);
          const qsChecked = qsItems.filter((k) => checklist[k]).length;
          const qsDone = qsChecked === section.items.length;
          return (
            <div key={key} style={{ ...S.card, padding: 0, overflow: "hidden", marginBottom: 8 }}>
              <div
                style={{
                  ...S.sectionHeader(qsOpen),
                  background: qsDone ? "#16a34a22" : "#27272a55",
                }}
                onClick={() => toggleQuickStart(key)}
              >
                <div style={S.row}>
                  <span style={{ fontSize: 12, color: "#71717a" }}>
                    {qsOpen ? "▼" : "▶"}
                  </span>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{section.title}</span>
                </div>
                <span style={{ fontSize: 12, color: "#71717a" }}>
                  {qsChecked}/{section.items.length}
                </span>
              </div>
              {qsOpen && (
                <div style={{ padding: "12px 18px 18px" }}>
                  {section.items.map((item, i) => {
                    const itemKey = `qs-${key}-${i}`;
                    const checked = !!checklist[itemKey];
                    return (
                      <div
                        key={itemKey}
                        style={S.checkItem}
                        onClick={() => toggleCheck(itemKey)}
                      >
                        <div style={S.checkBox(checked)}>
                          {checked && "✓"}
                        </div>
                        <span style={{
                          textDecoration: checked ? "line-through" : "none",
                          color: checked ? "#71717a" : "#d4d4d8",
                        }}>
                          {item.text}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 프로필 적용 확인 모달 */}
      <ConfirmModal
        show={!!showProfileConfirm}
        message="현재 설정을 이 프로필로 교체하시겠습니까? 기존 설정은 자동 백업됩니다."
        onConfirm={() => applyProfile(showProfileConfirm)}
        onCancel={() => setShowProfileConfirm(null)}
      />
    </div>
  );
}

/* ═══════════════════════════ App ══════════════════════════════ */
function App() {
  const [tab, setTab] = useState("overview");
  const { toasts, add: toast } = useToast();

  // 데이터 fetch
  const claudeMd   = useFetch("/api/claude-md");
  const settings   = useFetch("/api/settings");
  const skills     = useFetch("/api/skills");
  const plugins    = useFetch("/api/plugins");
  const connectors = useFetch("/api/connectors");
  const hooks      = useFetch("/api/hooks");
  const agents     = useFetch("/api/agents");

  const allLoading =
    claudeMd.loading && settings.loading && skills.loading &&
    plugins.loading && connectors.loading && hooks.loading && agents.loading;

  return (
    <div style={S.root}>
      {/* 글로벌 스타일 (애니메이션) */}
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(-8px); } to { opacity:1; transform:translateY(0); } }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #18181b; }
        ::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 3px; }
        body { margin: 0; background: #09090b; }
      `}</style>

      <Toast toasts={toasts} />

      <div style={S.container}>
        {/* Header */}
        <div style={S.header}>
          <div style={S.logo}>C</div>
          <div>
            <div style={S.headerTitle}>Claude 워크스페이스 대시보드</div>
            <div style={S.headerSub}>지침 · 스킬 · 커넥터 · 훅 · 에이전트 · 플러그인 · 설정</div>
          </div>
        </div>

        {/* Nav */}
        <nav style={S.nav}>
          {TABS.map((t) => (
            <button
              key={t.id}
              style={S.navBtn(tab === t.id)}
              onClick={() => setTab(t.id)}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </nav>

        {/* Content */}
        {allLoading ? (
          <Loader />
        ) : (
          <>
            {tab === "overview" && (
              <OverviewPanel
                claudeMd={claudeMd.data}
                skills={skills.data}
                connectors={connectors.data}
                plugins={plugins.data}
                settings={settings.data}
                hooks={hooks.data}
                agents={agents.data}
              />
            )}

            {tab === "directives" && (
              claudeMd.loading ? <Loader /> : claudeMd.error ? (
                <div style={S.card}>
                  <div style={S.errorText}>지침 로드 실패: {claudeMd.error}</div>
                  <button style={{ ...S.btnSecondary, marginTop: 12 }} onClick={claudeMd.reload}>
                    다시 시도
                  </button>
                </div>
              ) : (
                <DirectivesPanel data={claudeMd.data} reload={claudeMd.reload} toast={toast} />
              )
            )}

            {tab === "skills" && (
              skills.loading ? <Loader /> : skills.error ? (
                <div style={S.card}>
                  <div style={S.errorText}>스킬 로드 실패: {skills.error}</div>
                  <button style={{ ...S.btnSecondary, marginTop: 12 }} onClick={skills.reload}>
                    다시 시도
                  </button>
                </div>
              ) : (
                <SkillsPanel data={skills.data} reload={skills.reload} />
              )
            )}

            {tab === "connectors" && (
              connectors.loading ? <Loader /> : connectors.error ? (
                <div style={S.card}>
                  <div style={S.errorText}>커넥터 로드 실패: {connectors.error}</div>
                  <button style={{ ...S.btnSecondary, marginTop: 12 }} onClick={connectors.reload}>
                    다시 시도
                  </button>
                </div>
              ) : (
                <ConnectorsPanel data={connectors.data} />
              )
            )}

            {tab === "hooks" && (
              hooks.loading ? <Loader /> : hooks.error ? (
                <div style={S.card}><div style={S.errorText}>훅 로드 실패: {hooks.error}</div></div>
              ) : (
                <HooksPanel data={hooks.data} />
              )
            )}

            {tab === "agents" && (
              agents.loading ? <Loader /> : agents.error ? (
                <div style={S.card}><div style={S.errorText}>에이전트 로드 실패: {agents.error}</div></div>
              ) : (
                <AgentsPanel data={agents.data} reload={agents.reload} />
              )
            )}

            {tab === "monitor" && (
              agents.loading ? <Loader /> : agents.error ? (
                <div style={S.card}><div style={S.errorText}>에이전트 로드 실패</div></div>
              ) : (
                <MonitorPanel data={agents.data} />
              )
            )}

            {tab === "capabilities" && (
              <CapabilitiesPanel
                agents={agents.data}
                skills={skills.data}
                connectors={connectors.data}
                hooks={hooks.data}
                plugins={plugins.data}
                settings={settings.data}
              />
            )}

            {tab === "plugins" && (
              plugins.loading ? <Loader /> : plugins.error ? (
                <div style={S.card}>
                  <div style={S.errorText}>플러그인 로드 실패: {plugins.error}</div>
                  <button style={{ ...S.btnSecondary, marginTop: 12 }} onClick={plugins.reload}>
                    다시 시도
                  </button>
                </div>
              ) : (
                <PluginsPanel data={plugins.data} settings={settings.data} />
              )
            )}

            {tab === "settings" && (
              settings.loading ? <Loader /> : settings.error ? (
                <div style={S.card}>
                  <div style={S.errorText}>설정 로드 실패: {settings.error}</div>
                  <button style={{ ...S.btnSecondary, marginTop: 12 }} onClick={settings.reload}>
                    다시 시도
                  </button>
                </div>
              ) : (
                <SettingsPanel data={settings.data} reload={settings.reload} toast={toast} />
              )
            )}

            {tab === "guide" && (
              <GuidePanel toast={toast} settingsReload={settings.reload} claudeMdReload={claudeMd.reload} />
            )}

            {tab === "harness" && (
              <HarnessPanel
                claudeMd={claudeMd.data}
                settings={settings.data}
                hooks={hooks.data}
                agents={agents.data}
                skills={skills.data}
                connectors={connectors.data}
                plugins={plugins.data}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════ HarnessPanel ═══════════════════════════════ */
function HarnessPanel({ claudeMd, settings, hooks, agents, skills, connectors, plugins }) {
  const [showGuide, setShowGuide] = React.useState(false);
  const [showScoreCriteria, setShowScoreCriteria] = React.useState(false);
  const activeHooks = (hooks?.hooks ?? []).filter(h => h.enabled !== false).length;
  const items = [
    { label: "CLAUDE.md", criterion: "섹션 2개+",       detail: `현재 ${claudeMd?.sections?.length ?? 0}개 섹션`,              pass: (claudeMd?.sections?.length ?? 0) >= 2,           score: 20 },
    { label: "권한 설정", criterion: "allow 항목 2개+", detail: `현재 ${hooks?.permissions?.allow?.length ?? 0}개 허용`,          pass: (hooks?.permissions?.allow?.length ?? 0) >= 2,    score: 15 },
    { label: "훅",        criterion: "활성 훅 1개+",    detail: `현재 ${activeHooks}개 활성`,                                   pass: activeHooks >= 1,                                 score: 15 },
    { label: "에이전트",  criterion: "에이전트 3개+",   detail: `현재 ${agents?.agents?.length ?? 0}개`,                        pass: (agents?.agents?.length ?? 0) >= 3,               score: 15 },
    { label: "스킬",      criterion: "스킬 5개+",       detail: `현재 ${Array.isArray(skills) ? skills.length : 0}개`,                                                                           pass: (Array.isArray(skills) ? skills.length : 0) >= 5,                                                                           score: 15 },
    { label: "커넥터",    criterion: "MCP 커넥터 1개+", detail: `현재 ${(connectors?.platform?.length ?? 0) + (connectors?.local?.length ?? 0)}개`,                                             pass: ((connectors?.platform?.length ?? 0) + (connectors?.local?.length ?? 0)) >= 1,                                             score: 10 },
    { label: "플러그인",  criterion: "플러그인 1개+",   detail: `현재 ${Array.isArray(plugins) ? plugins.length : 0}개`,                                                                          pass: (Array.isArray(plugins) ? plugins.length : 0) >= 1,                                                                         score: 10 },
  ];
  const total = items.filter(i => i.pass).reduce((s, i) => s + i.score, 0);
  const color = total >= 80 ? "#4ade80" : total >= 50 ? "#fbbf24" : "#f87171";

  const guide = [
    {
      icon: "📄", label: "CLAUDE.md", score: 20, tab: "지침",
      analogy: "Claude에게 전달하는 '업무 매뉴얼'",
      desc: "CLAUDE.md는 Claude가 매번 자동으로 읽는 나만의 규칙서입니다. 여기에 '이렇게 답해줘', '이 규칙은 꼭 지켜줘' 같은 지시를 쓰면 Claude가 언제나 그대로 따릅니다.",
      criterion: "섹션(##로 구분된 항목)이 2개 이상 있어야 통과 → 20점",
      howto: "상단 '지침' 탭 → CLAUDE.md 편집 → ## 제목 형식으로 항목을 2개 이상 추가하세요.",
      tip: "예시: ## 응답 스타일 → '항상 한국어로 답해줘' / ## 금지 사항 → '코드 없이 설명만 해줘'",
    },
    {
      icon: "🔐", label: "권한 설정", score: 15, tab: "설정",
      analogy: "Claude에게 허용된 '출입증' 목록",
      desc: "Claude가 어떤 파일을 읽고 쓸 수 있는지 허가 목록을 만드는 것입니다. 출입증이 없으면 Claude가 파일을 건드리지 못해서 작업이 막힙니다.",
      criterion: "allow(허용) 항목이 2개 이상 있어야 통과 → 15점",
      howto: "상단 '설정' 탭 → settings.json → permissions.allow 배열에 경로를 2개 이상 추가하세요.",
      tip: "예시: [\"/home/user/projects/**\", \"/tmp/**\"] — 작업할 폴더 경로를 추가하면 됩니다.",
    },
    {
      icon: "🪝", label: "훅", score: 15, tab: "훅",
      analogy: "특정 상황에 자동으로 실행되는 '알람'",
      desc: "훅은 Claude가 특정 행동을 할 때(파일 저장, 명령 실행 등) 자동으로 뭔가를 실행시키는 장치입니다. 예를 들어 파일을 수정할 때마다 자동으로 백업하게 설정할 수 있어요.",
      criterion: "활성화된 훅이 1개 이상 있어야 통과 → 15점",
      howto: "상단 '훅' 탭 → 새 훅 추가 → 이름·이벤트·실행 명령을 입력하고 활성화(켜기) 하세요.",
      tip: "처음이라면 PreToolUse 이벤트에 echo '작업 시작' 정도로 테스트해 보세요.",
    },
    {
      icon: "🤖", label: "에이전트", score: 15, tab: "에이전트",
      analogy: "특정 분야 전문가처럼 행동하는 'AI 역할 카드'",
      desc: "에이전트는 Claude가 특정 임무에 맞게 행동하도록 설정한 역할 프리셋입니다. '코드 리뷰 전문가', '번역 도우미' 같은 역할 카드를 미리 만들어두면 필요할 때 바로 꺼내 씁니다.",
      criterion: "에이전트가 3개 이상 정의되어 있어야 통과 → 15점",
      howto: "상단 '에이전트' 탭 → 새 에이전트 추가 → 이름·설명·시스템 프롬프트를 입력하세요.",
      tip: "예시 3개: '글쓰기 도우미', '코드 디버거', '일정 정리 비서' — 자신이 자주 쓰는 용도로 만드세요.",
    },
    {
      icon: "⚡", label: "스킬", score: 15, tab: "스킬",
      analogy: "Claude에게 가르쳐 준 '특기 레시피'",
      desc: "스킬은 Claude가 특정 작업을 수행하는 방법을 담은 지식 카드입니다. 예를 들어 '이 형식으로 이메일 써줘'를 매번 설명하는 대신, 한 번 스킬로 저장해두면 그냥 이름만 불러도 됩니다.",
      criterion: "스킬이 5개 이상 등록되어 있어야 통과 → 15점",
      howto: "상단 '스킬' 탭 → 새 스킬 추가 → 이름과 내용(어떻게 할지 지시문)을 작성하세요.",
      tip: "자주 반복하는 요청을 스킬로 만들면 시간이 크게 절약됩니다. 5개가 막막하면 복사 후 변형하세요.",
    },
    {
      icon: "🔗", label: "커넥터", score: 10, tab: "커넥터",
      analogy: "Claude가 외부 도구와 연결되는 '플러그 소켓'",
      desc: "커넥터(MCP)는 Claude가 외부 서비스(구글, 깃허브, 데이터베이스 등)와 직접 대화할 수 있게 연결해주는 다리입니다. 없으면 Claude가 파일과 인터넷 밖에 못 씁니다.",
      criterion: "MCP 커넥터가 1개 이상 설정되어 있어야 통과 → 10점",
      howto: "상단 '커넥터' 탭에서 연결된 MCP 도구를 확인하세요. 없다면 Claude Code 설정에서 MCP 서버를 추가해야 합니다.",
      tip: "가장 쉬운 시작: filesystem MCP(로컬 파일 접근)나 fetch MCP(웹 검색) 중 하나를 추가해 보세요.",
    },
    {
      icon: "🔌", label: "플러그인", score: 10, tab: "플러그인",
      analogy: "Claude의 능력을 확장하는 '앱 추가 설치'",
      desc: "플러그인은 Claude Code에 새 기능 묶음을 통째로 추가하는 확장팩입니다. 스킬·에이전트·훅이 플러그인 하나에 패키지로 묶여 있어, 설치 한 번으로 수십 가지 기능이 생깁니다.",
      criterion: "플러그인이 1개 이상 설치되어 있어야 통과 → 10점",
      howto: "상단 '플러그인' 탭에서 설치된 플러그인을 확인하세요. Claude Code CLI에서 플러그인을 설치하면 여기에 표시됩니다.",
      tip: "플러그인은 Claude Code 마켓플레이스나 GitHub에서 찾을 수 있습니다. 하나만 설치해도 10점 획득!",
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ fontSize: 18, fontWeight: 700, color: "#f4f4f5" }}>🏗️ 하네스 점수</div>

      {/* 점수 표시 */}
      <div style={{ display: "flex", alignItems: "center", gap: 24, background: "#18181b", border: "1px solid #27272a", borderRadius: 12, padding: 24 }}>
        <div style={{ fontSize: 64, fontWeight: 800, color, lineHeight: 1 }}>{total}</div>
        <div>
          <div style={{ fontSize: 16, color: "#a1a1aa" }}>/ 100점</div>
          <div style={{ fontSize: 13, color: "#71717a", marginTop: 4 }}>
            {total >= 80
              ? "✅ 최적 구성 — Claude가 최대 능력을 발휘할 수 있어요"
              : total >= 50
              ? "⚠️ 개선 필요 — 아래 미흡 항목을 채우면 훨씬 강력해져요"
              : "❌ 미흡 — 아래 가이드를 보고 하나씩 채워보세요"}
          </div>
        </div>
      </div>

      {/* 7개 항목 체크리스트 */}
      <div style={S.card}>
        <div style={{ fontWeight: 600, color: "#f4f4f5", marginBottom: 16 }}>항목별 점검</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {items.map(item => (
            <div key={item.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#09090b", borderRadius: 8, padding: "10px 16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 16, color: item.pass ? "#4ade80" : "#f87171" }}>{item.pass ? "✓" : "✗"}</span>
                <div>
                  <div style={{ fontSize: 14, color: item.pass ? "#e4e4e7" : "#71717a" }}>{item.label}</div>
                  <div style={{ fontSize: 11, color: "#52525b" }}>{item.criterion} · {item.detail}</div>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 12, color: item.pass ? "#4ade80" : "#f87171" }}>
                  {item.pass ? "통과" : "미흡"}
                </span>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                  <span style={{ background: item.pass ? "#14532d" : "#3f1111", border: `1px solid ${item.pass ? "#166534" : "#7f1d1d"}`, borderRadius: 6, padding: "2px 8px", fontSize: 12, fontWeight: 700, color: item.pass ? "#4ade80" : "#f87171" }}>
                    {item.pass ? item.score : 0}점
                  </span>
                  <span style={{ fontSize: 10, color: "#52525b" }}>{item.score}점 만점</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 📊 점수 측정 기준 — 토글 */}
      <button
        onClick={() => setShowScoreCriteria(v => !v)}
        style={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: 10, padding: "12px 20px", color: "#e4e4e7", fontSize: 14, fontWeight: 600, textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}
      >
        <span>{showScoreCriteria ? "▲" : "▼"}</span>
        <span>📊 점수 측정 기준</span>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "#71717a", fontWeight: 400 }}>어떻게 계산되나요?</span>
      </button>
      {showScoreCriteria && (
        <div style={{ background: "#18181b", border: "1px solid #27272a", borderRadius: 12, padding: 20 }}>
          <div style={{ fontSize: 12, color: "#a1a1aa", lineHeight: 1.7, marginBottom: 14 }}>
            총 <strong style={{ color: "#f4f4f5" }}>7개 항목</strong>을 각각 점검하여, 통과하면 배정된 점수가 더해집니다.
            모두 통과하면 <strong style={{ color: "#4ade80" }}>100점</strong>. 하나도 안 되면 <strong style={{ color: "#f87171" }}>0점</strong>.
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {items.map(item => (
              <div key={item.label + "_row"} style={{ display: "grid", gridTemplateColumns: "1fr 60px 1fr", gap: 8, alignItems: "center", background: "#09090b", borderRadius: 8, padding: "8px 14px" }}>
                <span style={{ fontSize: 13, color: item.pass ? "#e4e4e7" : "#71717a" }}>{item.label}</span>
                <span style={{ fontSize: 13, color: "#a78bfa", fontWeight: 700, textAlign: "center" }}>+{item.score}점</span>
                <span style={{ fontSize: 11, color: "#52525b" }}>{item.criterion}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, fontSize: 11, color: "#52525b", textAlign: "right" }}>
            합계: 20 + 15 + 15 + 15 + 15 + 10 + 10 = <strong style={{ color: "#a78bfa" }}>100점</strong>
          </div>
        </div>
      )}

      {/* ── 좋은 하네스란? ── */}
      <div style={{ background: "#18181b", border: "1px solid #27272a", borderRadius: 12, padding: 20 }}>
        <div style={{ fontWeight: 700, color: "#f4f4f5", fontSize: 14, marginBottom: 14 }}>🏆 좋은 하네스의 기준 — 몇 점이면 충분한가요?</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ background: "#052e16", border: "1px solid #166534", borderRadius: 10, padding: "14px 16px" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#4ade80", marginBottom: 6 }}>✅ 80~100점 — 최적 하네스</div>
            <div style={{ fontSize: 12, color: "#86efac", lineHeight: 1.7 }}>
              Claude가 모든 기능을 최대한 활용할 수 있는 상태입니다.
              지침·권한·자동화·전문 에이전트가 모두 갖춰져 있어서 반복 작업을 대폭 줄이고
              원하는 방식으로 정확하게 동작합니다. <strong>이 점수를 목표로 하세요.</strong>
            </div>
          </div>
          <div style={{ background: "#1c1405", border: "1px solid #92400e", borderRadius: 10, padding: "14px 16px" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#fbbf24", marginBottom: 6 }}>⚠️ 50~79점 — 기본 하네스</div>
            <div style={{ fontSize: 12, color: "#fde68a", lineHeight: 1.7 }}>
              기본적인 사용은 가능하지만 Claude의 잠재력을 절반도 못 쓰고 있는 상태입니다.
              일부 자동화가 누락되어 있어 매번 같은 설명을 반복하거나
              Claude가 예상치 못한 방향으로 행동할 수 있습니다.
            </div>
          </div>
          <div style={{ background: "#1c0505", border: "1px solid #7f1d1d", borderRadius: 10, padding: "14px 16px" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#f87171", marginBottom: 6 }}>❌ 0~49점 — 미설정 상태</div>
            <div style={{ fontSize: 12, color: "#fca5a5", lineHeight: 1.7 }}>
              Claude가 기본 대화 기능만 사용할 수 있는 상태입니다.
              개인화된 규칙도 없고, 자동화도 없고, 전문 역할도 없습니다.
              아래 가이드를 보고 하나씩 채워나가면 점수가 빠르게 올라갑니다.
            </div>
          </div>
        </div>
      </div>

      {/* 가이드 토글 버튼 */}
      <button
        onClick={() => setShowGuide(v => !v)}
        style={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: 10, padding: "12px 20px", color: "#a78bfa", fontSize: 14, fontWeight: 600, textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}
      >
        <span>{showGuide ? "▲" : "▼"}</span>
        <span>📖 항목별 만들기 가이드 {showGuide ? "닫기" : "보기"}</span>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "#71717a", fontWeight: 400 }}>비개발자도 따라할 수 있어요</span>
      </button>

      {/* 접힘/펼침 가이드 카드 */}
      {showGuide && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ fontSize: 13, color: "#71717a", padding: "0 4px" }}>
            각 항목을 채우면 점수가 올라가요. 미흡한 항목부터 확인해 보세요.
          </div>
          {guide.map((g, idx) => {
            const passed = items[idx]?.pass;
            return (
              <div key={g.label} style={{ background: "#18181b", border: `1px solid ${passed ? "#166534" : "#3f3f46"}`, borderRadius: 12, padding: "18px 20px", display: "flex", flexDirection: "column", gap: 10 }}>
                {/* 헤더 */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 20 }}>{g.icon}</span>
                    <span style={{ fontSize: 15, fontWeight: 700, color: passed ? "#4ade80" : "#f4f4f5" }}>{g.label}</span>
                    <span style={{ fontSize: 11, background: passed ? "#14532d" : "#3f3f46", color: passed ? "#4ade80" : "#a1a1aa", borderRadius: 6, padding: "2px 8px" }}>
                      {passed ? "✓ 통과" : "✗ 미흡"}
                    </span>
                  </div>
                  <span style={{ fontSize: 13, color: "#a78bfa", fontWeight: 600 }}>+{g.score}점</span>
                </div>

                {/* 비유 */}
                <div style={{ background: "#09090b", borderRadius: 8, padding: "10px 14px", borderLeft: "3px solid #a78bfa" }}>
                  <span style={{ fontSize: 11, color: "#71717a" }}>한마디로 → </span>
                  <span style={{ fontSize: 13, color: "#c4b5fd", fontWeight: 600 }}>{g.analogy}</span>
                </div>

                {/* 설명 */}
                <div style={{ fontSize: 13, color: "#a1a1aa", lineHeight: 1.7 }}>{g.desc}</div>

                {/* 기준 */}
                <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                  <span style={{ fontSize: 11, color: "#fbbf24", fontWeight: 600, whiteSpace: "nowrap", marginTop: 1 }}>통과 기준</span>
                  <span style={{ fontSize: 12, color: "#d4d4d8" }}>{g.criterion}</span>
                </div>

                {/* 방법 */}
                <div style={{ background: "#0f172a", borderRadius: 8, padding: "10px 14px" }}>
                  <div style={{ fontSize: 11, color: "#38bdf8", fontWeight: 600, marginBottom: 4 }}>📌 어떻게 하나요?</div>
                  <div style={{ fontSize: 12, color: "#94a3b8", lineHeight: 1.6 }}>{g.howto}</div>
                </div>

                {/* 팁 */}
                <div style={{ fontSize: 12, color: "#71717a", fontStyle: "italic", paddingLeft: 4 }}>
                  💡 {g.tip}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default App;
