import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { execSync } from 'child_process';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const CLAUDE_DIR = path.join(os.homedir(), '.claude');

const PROJECT_ROOTS = [
  { base: path.join(os.homedir(), 'Desktop', 'claude', '가동중인 앱'), category: '가동중인 앱' },
  { base: path.join(os.homedir(), 'Desktop', 'claude', 'cowork'), category: 'Cowork 프로젝트' },
  { base: path.join(os.homedir(), 'Desktop', 'claude', 'growbit-bot'), category: '공통 봇', single: true },
];

/** Ensure a directory exists (recursive). */
async function ensureDir(dirPath) {
  try {
    await fs.mkdir(dirPath, { recursive: true });
  } catch {
    // already exists – ignore
  }
}

/** Collect the full request body as a string. */
function collectBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

/** Send a JSON response. */
function json(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

/** Send a JSON error response. */
function jsonError(res, message, status = 500) {
  json(res, { error: message }, status);
}

// ---------------------------------------------------------------------------
// CLAUDE.md parsing / serialising
// ---------------------------------------------------------------------------

/**
 * Parse markdown into sections.
 * Headings (# or ##) become section titles; list items (- ) underneath become
 * content arrays. Non-list lines are kept as-is in the content array.
 */
function parseClaudeMd(raw) {
  const lines = raw.split('\n');
  const sections = [];
  let current = null;

  for (const line of lines) {
    const headingMatch = line.match(/^#{1,2}\s+(.+)/);
    if (headingMatch) {
      current = { title: headingMatch[1].trim(), content: [] };
      sections.push(current);
      continue;
    }
    if (current) {
      const itemMatch = line.match(/^-\s+(.*)/);
      if (itemMatch) {
        current.content.push(itemMatch[1].trim());
      } else if (line.trim() !== '') {
        current.content.push(line.trim());
      }
    }
  }

  return sections;
}

/**
 * Convert sections array back to markdown.
 */
function sectionsToMarkdown(sections) {
  return sections
    .map((s) => {
      const heading = `# ${s.title}`;
      const items = (s.content || []).map((c) => `- ${c}`).join('\n');
      return items ? `${heading}\n${items}` : heading;
    })
    .join('\n\n');
}

// ---------------------------------------------------------------------------
// SKILL.md YAML frontmatter parser (no external library)
// ---------------------------------------------------------------------------

function parseSkillMd(raw) {
  const result = { name: '', description: '', content: raw };

  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!fmMatch) return result;

  const frontmatter = fmMatch[1];
  const body = fmMatch[2];

  const nameMatch = frontmatter.match(/^name:\s*(.+)$/m);
  const descMatch = frontmatter.match(/^description:\s*(.+)$/m);

  if (nameMatch) result.name = nameMatch[1].trim().replace(/^["']|["']$/g, '');
  if (descMatch) result.description = descMatch[1].trim().replace(/^["']|["']$/g, '');
  result.content = body.trim();

  return result;
}

// ---------------------------------------------------------------------------
// API route handlers
// ---------------------------------------------------------------------------

async function handleGetClaudeMd(_req, res) {
  const filePath = path.join(CLAUDE_DIR, 'CLAUDE.md');
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    json(res, { raw, sections: parseClaudeMd(raw) });
  } catch (err) {
    if (err.code === 'ENOENT') {
      json(res, { raw: '', sections: [] });
    } else {
      jsonError(res, err.message);
    }
  }
}

async function handlePutClaudeMd(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    let markdown;

    if (body.raw != null) {
      markdown = body.raw;
    } else if (body.sections) {
      markdown = sectionsToMarkdown(body.sections);
    } else {
      return jsonError(res, 'Body must contain "raw" or "sections"', 400);
    }

    await ensureDir(CLAUDE_DIR);
    const filePath = path.join(CLAUDE_DIR, 'CLAUDE.md');
    await fs.writeFile(filePath, markdown, 'utf-8');
    json(res, { ok: true });
  } catch (err) {
    jsonError(res, err.message);
  }
}

async function handleGetSettings(_req, res) {
  const filePath = path.join(CLAUDE_DIR, 'settings.json');
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    json(res, JSON.parse(raw));
  } catch (err) {
    if (err.code === 'ENOENT') {
      json(res, {});
    } else {
      jsonError(res, err.message);
    }
  }
}

async function handlePutSettings(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const filePath = path.join(CLAUDE_DIR, 'settings.json');

    // Backup existing file before overwriting
    try {
      const existing = await fs.readFile(filePath, 'utf-8');
      const backupDir = path.join(CLAUDE_DIR, 'backups');
      await ensureDir(backupDir);
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      await fs.writeFile(
        path.join(backupDir, `settings-${timestamp}.json`),
        existing,
        'utf-8',
      );
    } catch {
      // No existing file to back up – that's fine
    }

    await ensureDir(CLAUDE_DIR);
    await fs.writeFile(filePath, JSON.stringify(body, null, 2), 'utf-8');
    json(res, { ok: true });
  } catch (err) {
    jsonError(res, err.message);
  }
}

async function handleGetSkills(_req, res) {
  const skills = [];

  // 1. User skills: ~/.claude/skills/*/SKILL.md
  const userSkillsDir = path.join(CLAUDE_DIR, 'skills');
  try {
    const entries = await fs.readdir(userSkillsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const skillMdPath = path.join(userSkillsDir, entry.name, 'SKILL.md');
      try {
        const raw = await fs.readFile(skillMdPath, 'utf-8');
        const parsed = parseSkillMd(raw);
        skills.push({
          id: entry.name,
          name: parsed.name || entry.name,
          description: parsed.description,
          path: skillMdPath,
          source: 'user',
          content: parsed.content,
        });
      } catch {
        // SKILL.md not found in this directory – skip
      }
    }
  } catch {
    // skills directory doesn't exist – skip
  }

  // 2. Plugin skills: ~/.claude/plugins/cache/<marketplace>/<plugin>/<version>/skills/*/SKILL.md
  const pluginCacheDir = path.join(CLAUDE_DIR, 'plugins', 'cache');
  try {
    // Recursively find all SKILL.md files under pluginCacheDir
    async function findSkillFiles(dir, depth = 0) {
      if (depth > 6) return; // safety limit
      try {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        for (const entry of entries) {
          if (!entry.isDirectory()) continue;
          const fullPath = path.join(dir, entry.name);
          const skillMdPath = path.join(fullPath, 'SKILL.md');
          try {
            const raw = await fs.readFile(skillMdPath, 'utf-8');
            const parsed = parseSkillMd(raw);
            skills.push({
              id: entry.name,
              name: parsed.name || entry.name,
              description: parsed.description,
              path: skillMdPath,
              source: 'plugin',
              content: parsed.content,
            });
          } catch {
            // No SKILL.md here – recurse deeper
            await findSkillFiles(fullPath, depth + 1);
          }
        }
      } catch {
        // Directory unreadable – skip
      }
    }
    await findSkillFiles(pluginCacheDir);
  } catch {
    // Plugin cache directory doesn't exist – skip
  }

  json(res, skills);
}

async function handleGetPlugins(_req, res) {
  try {
    const names = new Set();
    // 1. installed_plugins.json
    try {
      const raw = await fs.readFile(path.join(CLAUDE_DIR, 'plugins', 'installed_plugins.json'), 'utf-8');
      const parsed = JSON.parse(raw);
      Object.keys(parsed.plugins || {}).forEach(k => names.add(k));
    } catch { /* missing */ }
    // 2. ~/.claude/plugins/cache/
    try {
      const entries = await fs.readdir(path.join(CLAUDE_DIR, 'plugins', 'cache'), { withFileTypes: true });
      entries.filter(e => e.isDirectory()).forEach(e => names.add(e.name));
    } catch { /* missing */ }
    // 3. %APPDATA%/claude-code/plugins/cache/ (Windows)
    if (process.env.APPDATA) {
      try {
        const entries = await fs.readdir(path.join(process.env.APPDATA, 'claude-code', 'plugins', 'cache'), { withFileTypes: true });
        entries.filter(e => e.isDirectory()).forEach(e => names.add(e.name));
      } catch { /* missing */ }
    }
    json(res, Array.from(names).map(name => ({ name })));
  } catch (err) {
    jsonError(res, err.message);
  }
}

// ---------------------------------------------------------------------------
// Template definitions for /api/apply-template
// ---------------------------------------------------------------------------

const GUIDE_TEMPLATES = {
  'basic-project': `# 프로젝트 계약

## 명령어
- dev: \`npm run dev\`
- test: \`npm test\`
- lint: \`npm run lint\`
- build: \`npm run build\`

## 안전 규칙
- \`.env*\` 파일 절대 수정 금지
- 파일 삭제 전 반드시 확인
- main 브랜치 force push 금지

## 스타일 규칙
- 기존 코드 패턴을 따른다
- 새 기능에는 테스트를 작성한다`,

  'cowork-global': `# 글로벌 지침

매 작업 전:
- ABOUT-ME를 먼저 읽는다
- 해당 PROJECTS 폴더가 있으면 실행 전 읽는다
- 해당 템플릿이 있으면 구조를 따른다

출력 규칙:
- CLAUDE-OUTPUTS에만 파일을 생성한다
- 승인 없이 파일을 삭제하지 않는다
- 브리프가 불완전하면 먼저 확인 질문한다
- 모든 결과물을 \`CLAUDE-OUTPUTS/\`에 저장한다
- 불확실한 정보는 명시적으로 표시한다`,

  'developer': `# 개발자 워크스페이스

## 명령어
- dev: \`pnpm dev\`
- test: \`pnpm test\`
- lint: \`pnpm lint\`
- build: \`pnpm build\`

## 안전 규칙
- \`.env*\` 파일 절대 수정 금지
- 파일 삭제 전 반드시 확인
- main 브랜치 force push 금지
- 커밋 전 테스트를 실행한다

## 코드 규칙
- 기존 코드 패턴을 따른다
- 작고 집중된 함수를 선호한다
- 새 기능에는 테스트를 추가한다
- TypeScript strict 모드를 사용한다`,

  'safety-rules': `# 안전 규칙

## 파일 안전
- 명시적 승인 없이 파일 삭제 금지
- .env, 인증 정보, 비밀 파일 수정 금지
- 대량 수정 전 반드시 백업

## Git 안전
- main/master 브랜치 force push 금지
- 게시된 커밋 수정 금지
- 실험은 반드시 새 브랜치에서 수행

## 실행 안전
- 파괴적 명령(rm -rf, DROP TABLE) 실행 금지
- 외부 API 호출 전 반드시 확인
- 권한 검사 우회 금지`,

  'tdd-workflow': `# 테스트 주도 개발(TDD) 규칙

## 기본 원칙
- 코드 작성 전에 테스트를 먼저 작성한다 (Red → Green → Refactor)
- 테스트 없이 새 기능 코드를 추가하지 않는다
- 테스트가 실패하는 것을 확인한 후 구현을 시작한다

## 테스트 작성 규칙
- 단위 테스트: 함수/메서드 단위로 격리하여 작성
- 통합 테스트: 실제 데이터베이스/API와 연결하여 검증
- 엣지 케이스: 빈 값, 최대값, 잘못된 입력 반드시 포함

## 커버리지 목표
- 핵심 비즈니스 로직: 90% 이상
- 유틸리티 함수: 100%
- UI 컴포넌트: 주요 인터랙션 커버

## 테스트 실행
- 커밋 전 반드시 전체 테스트 통과 확인
- CI/CD에서 테스트 실패 시 머지 차단`,

  'security-hardening': `# 보안 강화 지침

## 비밀 정보 관리
- API 키, 비밀번호를 코드에 직접 작성 금지
- 모든 비밀 정보는 환경 변수(.env) 또는 시크릿 매니저 사용
- .env 파일을 절대 git에 커밋하지 않는다

## 입력 검증
- 모든 사용자 입력은 서버/백엔드에서 검증
- SQL 쿼리에 직접 문자열 결합 금지 (파라미터 바인딩 사용)
- XSS 방지: innerHTML 직접 사용 금지, 입력값 이스케이프 처리

## 인증/권한
- 민감한 API 엔드포인트에 인증 미들웨어 적용
- 최소 권한 원칙 적용 (필요한 권한만 부여)
- 세션 토큰은 httpOnly, Secure 쿠키 사용

## 의존성 관리
- 패키지 설치 전 보안 취약점 확인 (npm audit)
- 정기적으로 의존성 업데이트 수행
- 검증되지 않은 패키지 사용 자제`,

  'frontend-react': `# React/프론트엔드 개발 규칙

## 컴포넌트 설계
- 컴포넌트는 단일 책임 원칙을 따른다
- props는 명확하게 타입을 정의한다 (TypeScript 또는 PropTypes)
- 재사용 가능한 컴포넌트는 /components 폴더에 분리

## 상태 관리
- 로컬 상태: useState, useReducer 사용
- 전역 상태: Context API 또는 Zustand/Jotai 사용
- 서버 상태: React Query 또는 SWR 권장

## 성능 최적화
- 불필요한 리렌더링 방지: useMemo, useCallback 적절히 활용
- 큰 목록은 가상화 (react-virtual 등) 적용
- 이미지 최적화: next/image 또는 lazy loading 사용

## 스타일링 규칙
- 인라인 스타일 최소화, CSS 모듈 또는 Tailwind 사용
- 다크모드/라이트모드 대응 필수
- 모바일 퍼스트 반응형 디자인`,

  'api-design': `# REST API 설계 규칙

## URL 설계
- 리소스는 명사 복수형 사용: /users, /products
- 동작은 HTTP 메서드로 표현: GET(조회), POST(생성), PUT/PATCH(수정), DELETE(삭제)
- 버전 관리: /api/v1/users 형식 사용

## 응답 형식
- 성공: { data: ..., message: "성공" }
- 실패: { error: "오류 메시지", code: "ERROR_CODE" }
- 목록: { data: [...], total: 100, page: 1, limit: 20 }

## HTTP 상태 코드
- 200: 성공, 201: 생성됨, 204: 삭제됨
- 400: 잘못된 요청, 401: 인증 필요, 403: 권한 없음, 404: 없음
- 500: 서버 오류 (클라이언트에 내부 정보 노출 금지)

## 보안
- 모든 엔드포인트에 인증/권한 검사 적용
- Rate limiting으로 과도한 요청 차단
- CORS 설정을 허용 도메인만으로 제한`,

  'multi-agent': `# 멀티 에이전트 오케스트레이션 규칙

## 에이전트 역할 분리
- 각 에이전트는 하나의 명확한 역할만 담당
- 역할 예시: 코드-작성자, 코드-리뷰어, 테스트-작성자, 문서-작성자
- 에이전트 간 직접 통신 금지 — 오케스트레이터를 통해 소통

## 작업 위임 원칙
- 복잡한 작업은 단계별로 분리하여 순서대로 위임
- 각 에이전트 결과물은 다음 에이전트의 입력으로 사용
- 실패 시 재시도 전략 명시 (최대 3회)

## 컨텍스트 공유
- 공유 컨텍스트는 명시적으로 전달 (묵시적 의존 금지)
- 에이전트별 독립적인 컨텍스트 범위 유지
- 민감한 정보는 에이전트에게 필요한 부분만 전달

## 품질 검증
- 각 에이전트 출력물은 다음 단계 진행 전 검증
- 중요 결정은 사람(Human-in-the-loop) 승인 후 진행`,

  'vibe-starter': `# 바이브코딩 시작 가이드

## Claude에게 말하는 방법
- 원하는 것을 자연스럽게 한국어로 말하세요
- "~해줘", "~만들어줘", "~고쳐줘" 형식으로 요청하면 됩니다
- 기술 용어를 몰라도 괜찮아요 — 결과로 설명해 주세요

## 작업 요청 팁
- 한 번에 하나씩 요청하는 것이 가장 효과적
- 원하는 모습을 구체적으로 설명할수록 좋아요
- 마음에 안 들면 "다시 해줘" 또는 "~부분을 바꿔줘"라고 하세요

## 파일 보호 규칙
- 중요한 파일은 수정 전에 "백업해줘"라고 요청
- 삭제 전에는 항상 확인을 받도록 Claude에게 미리 말해두세요
- .env 파일(비밀번호 파일)은 절대 건드리지 말라고 지시하세요

## 모르는 게 생겼을 때
- "이게 뭐야?", "왜 이렇게 했어?", "쉽게 설명해줘" — 언제든지 물어보세요
- 실수해도 괜찮아요 — "되돌려줘"라고 하면 복구할 수 있어요`,
};

// ---------------------------------------------------------------------------
// Guide API route handlers
// ---------------------------------------------------------------------------

async function handleApplyTemplate(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { template } = body;

    if (!template || !GUIDE_TEMPLATES[template]) {
      return jsonError(res, `Unknown template: "${template}". Valid: ${Object.keys(GUIDE_TEMPLATES).join(', ')}`, 400);
    }

    const templateContent = GUIDE_TEMPLATES[template];
    const filePath = path.join(CLAUDE_DIR, 'CLAUDE.md');

    await ensureDir(CLAUDE_DIR);

    let action;
    try {
      const existing = await fs.readFile(filePath, 'utf-8');
      await fs.writeFile(filePath, existing + '\n\n' + templateContent, 'utf-8');
      action = 'appended';
    } catch (err) {
      if (err.code === 'ENOENT') {
        await fs.writeFile(filePath, templateContent, 'utf-8');
        action = 'created';
      } else {
        throw err;
      }
    }

    json(res, { ok: true, action });
  } catch (err) {
    jsonError(res, err.message);
  }
}

async function handleCreateCoworkStructure(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const basePath = body.basePath || path.join(os.homedir(), 'CLAUDE-COWORK');

    const aboutMeMd = `# 자기소개

- [직업/역할을 적어주세요]
- [주요 업무 영역을 적어주세요]
- [선호하는 작업 스타일을 적어주세요]
- [Claude에게 알려줄 중요 사항]`;

    const workingRulesMd = `# 작업 규칙

- 브리프가 불완전하면 먼저 질문한다
- 승인 없이 파일을 삭제하지 않는다
- 모든 결과물을 \`CLAUDE-OUTPUTS/\`에 저장한다
- 불확실한 정보는 명시적으로 표시한다
- 명확한 권장 사항과 함께 간결하게 작성한다`;

    const weeklyBriefMd = `# 주간 브리프

## 핵심 요약
[이번 주 핵심 요약]

## 주요 변화
[주요 변화 3가지]

## 우리에게 중요한 점
[우리에게 중요한 점]

## 다음 행동 제안
[다음 행동 제안]`;

    // Create directories
    const dirs = [
      path.join(basePath, 'ABOUT-ME'),
      path.join(basePath, 'PROJECTS'),
      path.join(basePath, 'TEMPLATES'),
      path.join(basePath, 'CLAUDE-OUTPUTS'),
    ];
    for (const dir of dirs) {
      await ensureDir(dir);
    }

    // Create files
    const files = [
      { rel: 'ABOUT-ME/about-me.md', content: aboutMeMd },
      { rel: 'ABOUT-ME/working-rules.md', content: workingRulesMd },
      { rel: 'TEMPLATES/weekly-brief-template.md', content: weeklyBriefMd },
    ];
    const createdFiles = [];
    for (const f of files) {
      const fullPath = path.join(basePath, f.rel);
      await fs.writeFile(fullPath, f.content, 'utf-8');
      createdFiles.push(f.rel);
    }

    json(res, { ok: true, path: basePath, files: createdFiles });
  } catch (err) {
    jsonError(res, err.message);
  }
}

async function handleGetRecommendedSettings(_req, res) {
  const profiles = [
    {
      id: 'beginner',
      name: '초보자 추천',
      description: '안전한 기본 권한 설정',
      settings: {
        permissions: {
          allow: ['Read', 'Edit', 'Write', 'Glob', 'Grep'],
          deny: ['Read(./.env)', 'Read(./.env.*)'],
        },
        language: 'korean',
      },
    },
    {
      id: 'developer',
      name: '개발자 추천',
      description: '개발 도구 권한 + 안전 장치',
      settings: {
        permissions: {
          allow: [
            'Read', 'Edit', 'Write', 'Bash', 'Glob', 'Grep',
            'Bash(npm test)', 'Bash(npm run lint)',
          ],
          deny: ['Read(./.env)', 'Read(./.env.*)'],
        },
        language: 'korean',
        effortLevel: 'high',
      },
    },
    {
      id: 'power-user',
      name: '파워 유저',
      description: '전체 권한 + Hooks 안전장치',
      settings: {
        permissions: {
          allow: ['Read', 'Edit', 'Write', 'Bash', 'Glob', 'Grep'],
          deny: ['Read(./.env)', 'Read(./.env.*)'],
        },
        hooks: {
          PreToolUse: [
            {
              matcher: 'Bash',
              hooks: [
                {
                  type: 'command',
                  command:
                    'echo "$TOOL_INPUT" | grep -qE \'(rm\\s+-rf|DROP\\s+TABLE|force.push)\' && echo \'BLOCK: dangerous command\' && exit 1 || exit 0',
                },
              ],
            },
          ],
        },
        language: 'korean',
        effortLevel: 'high',
      },
    },
  ];

  json(res, { profiles });
}

async function handleGetConnectors(_req, res) {
  // Known claude.ai platform connectors (always available when connected)
  const platformConnectors = [
    { id: 'notion', name: 'Notion', icon: '📓', color: '#000', status: 'connected',
      tools: ['search','fetch','create-pages','update-page','create-database','create-view','update-view','get-comments','create-comment','duplicate-page','move-pages','get-teams','get-users'] },
    { id: 'slack', name: 'Slack', icon: '💬', color: '#4A154B', status: 'connected',
      tools: ['send-message','read-channel','read-thread','search-public','search-channels','search-users','create-canvas','read-canvas','update-canvas','schedule-message'] },
    { id: 'gmail', name: 'Gmail', icon: '✉️', color: '#EA4335', status: 'connected',
      tools: ['search-messages','read-message','read-thread','create-draft','list-drafts','list-labels','get-profile'] },
    { id: 'gcal', name: 'Google Calendar', icon: '📅', color: '#4285F4', status: 'connected',
      tools: ['list-events','create-event','update-event','delete-event','get-event','list-calendars','find-meeting-times','find-my-free-time','respond-to-event'] },
    { id: 'canva', name: 'Canva', icon: '🎨', color: '#00C4CC', status: 'connected',
      tools: ['generate-design','get-design','export-design','search-designs','create-folder','upload-asset','list-brand-kits','resize-design','comment-on-design'] },
    { id: 'figma', name: 'Figma', icon: '🖼', color: '#F24E1E', status: 'connected',
      tools: ['use-figma','get-design-context','get-screenshot','get-metadata','search-design-system','generate-diagram','create-new-file','code-connect'] },
  ];

  // MCP servers from settings.json
  const localConnectors = [];
  const settingsPath = path.join(CLAUDE_DIR, 'settings.json');
  try {
    const raw = await fs.readFile(settingsPath, 'utf-8');
    const settings = JSON.parse(raw);
    const mcpServers = settings.mcpServers || {};
    for (const [id, config] of Object.entries(mcpServers)) {
      localConnectors.push({
        id,
        name: id,
        type: 'mcp',
        config,
      });
    }
  } catch {
    // settings.json missing or unreadable
  }

  json(res, { platform: platformConnectors, local: localConnectors });
}

// ---------------------------------------------------------------------------
// Project scan / edit handlers
// ---------------------------------------------------------------------------

async function handleGetProjects(_req, res) {
  const projects = [];

  for (const root of PROJECT_ROOTS) {
    try {
      if (root.single) {
        // base itself is the project
        await addProject(projects, root.base, path.basename(root.base), root.category);
      } else {
        const entries = await fs.readdir(root.base, { withFileTypes: true });
        for (const entry of entries) {
          if (!entry.isDirectory()) continue;
          const projectPath = path.join(root.base, entry.name);
          await addProject(projects, projectPath, entry.name, root.category);
        }
      }
    } catch {
      // base directory doesn't exist – skip
    }
  }

  json(res, { projects });
}

async function addProject(list, projectPath, name, category) {
  const candidates = [
    path.join(projectPath, 'CLAUDE.md'),
    path.join(projectPath, '.claude', 'CLAUDE.md'),
  ];

  let claudeMdPath = null;
  let raw = '';
  let sections = [];

  for (const candidate of candidates) {
    try {
      raw = await fs.readFile(candidate, 'utf-8');
      claudeMdPath = candidate;
      sections = parseClaudeMd(raw);
      break;
    } catch {
      // not found – try next candidate
    }
  }

  list.push({
    name,
    path: projectPath,
    category,
    hasClaudeMd: claudeMdPath !== null,
    claudeMdPath,
    raw,
    sections,
  });
}

async function handleDeleteProjectClaudeMd(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { projectPath } = body;
    if (!projectPath) return jsonError(res, 'projectPath is required', 400);

    // CLAUDE.md 또는 .claude/CLAUDE.md 찾기
    const candidates = [
      path.join(projectPath, 'CLAUDE.md'),
      path.join(projectPath, '.claude', 'CLAUDE.md'),
    ];
    let deleted = false;
    for (const c of candidates) {
      try {
        await fs.unlink(c);
        deleted = true;
        break;
      } catch { /* file not found, try next */ }
    }
    if (!deleted) return jsonError(res, 'CLAUDE.md not found', 404);
    json(res, { ok: true });
  } catch (err) {
    jsonError(res, err.message);
  }
}

async function handlePutProjectClaudeMd(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { projectPath } = body;

    if (!projectPath) {
      return jsonError(res, '"projectPath" is required', 400);
    }

    // Verify the directory exists
    try {
      const stat = await fs.stat(projectPath);
      if (!stat.isDirectory()) {
        return jsonError(res, 'projectPath is not a directory', 400);
      }
    } catch {
      return jsonError(res, 'projectPath does not exist', 400);
    }

    let markdown;
    if (body.raw != null) {
      markdown = body.raw;
    } else if (body.sections) {
      markdown = sectionsToMarkdown(body.sections);
    } else {
      return jsonError(res, 'Body must contain "raw" or "sections"', 400);
    }

    const filePath = path.join(projectPath, 'CLAUDE.md');
    await fs.writeFile(filePath, markdown, 'utf-8');
    json(res, { ok: true, path: filePath });
  } catch (err) {
    jsonError(res, err.message);
  }
}

const PROJECT_TEMPLATES = {
  app: (name) => `# ${name} 프로젝트 지침

## 기술 스택
- [프레임워크, 언어, DB 등을 적어주세요]

## 명령어
- 개발: \`npm run dev\`
- 테스트: \`npm test\`
- 빌드: \`npm run build\`
- 배포: [배포 명령어]

## 배포 정보
- URL: [배포 URL]
- 방식: [배포 방식]

## 디렉토리 구조
[핵심 디렉토리 설명]

## 작업 규칙
- 기존 코드 패턴을 따른다
- 새 기능에는 테스트를 추가한다
- PR 전에 lint와 빌드를 확인한다`,

  cowork: (name) => `# ${name} 프로젝트 지침

## 역할 정의
- Claude는 [역할]이다
- 핵심 목표: [목표]

## 브랜드 보이스
- 톤: [톤앤매너]
- 금지 표현: [금지 사항]
- 필수 포함: [필수 요소]

## 작업 흐름
1. [단계 1]
2. [단계 2]
3. [단계 3]
4. 검증 체크리스트 확인
5. present_files로 전달

## 완료 기준
- [ ] 품질 체크 완료
- [ ] 브랜드 톤 준수 확인
- [ ] present_files로 결과물 전달`,

  bot: (name) => `# ${name} 프로젝트 지침

## 정체성
- [봇의 역할과 성격]

## 핵심 역할
1. [역할 1]
2. [역할 2]
3. [역할 3]

## 응답 규칙
- 언어: 항상 한국어
- 톤: [톤앤매너]
- [추가 규칙]

## 지식 참조
- [참조할 파일이나 DB]`,

  'api-server': (name) => `# ${name} 프로젝트 지침

## 기술 스택
- [프레임워크: Express/Fastify/NestJS 등]
- [언어: TypeScript/JavaScript]
- [DB: PostgreSQL/MongoDB/Supabase 등]
- [인증: JWT/OAuth/Supabase Auth 등]

## 명령어
- 개발: \`npm run dev\`
- 테스트: \`npm test\`
- 린트: \`npm run lint\`
- 빌드: \`npm run build\`
- 마이그레이션: \`[마이그레이션 명령어]\`

## 디렉토리 규칙
- UI 컴포넌트: \`src/components/\`
- API 라우트: \`src/api/\`
- 공유 타입: \`src/types/\`

## API 규칙
- 모든 요청 body는 zod로 검증한다
- 응답 형식: \`{ data, error }\`
- 내부 스택 트레이스를 절대 노출하지 않는다
- 에러 코드는 HTTP 표준을 따른다

## 안전 규칙
- \`.env*\` 파일 수정 금지
- 파일 삭제 전 반드시 확인
- 테스트 통과 전 커밋하지 않는다`,

  marketing: (name) => `# ${name} 프로젝트 지침

## 역할 정의
- Claude는 마케팅 콘텐츠 전문 작성 어시스턴트이다
- 핵심 목표: SEO 최적화 + 전환(문의/예약/구매) 유도 콘텐츠 제작

## 브랜드 보이스
- 톤: [전문적이되 친근한/구어체/격식체 등]
- 금지 표현: "업계 최고", "혁신적인", 근거 없는 수치, 경쟁사 비방
- 필수 포함: 전략적 CTA (뻔한 "팔로우 해주세요" 금지)

## 콘텐츠 유형별 규칙

### 블로그
- 키워드 확인 → 경쟁 글 분석 → 본문 작성 → 검증
- SEO 제목/소제목에 키워드 자연 삽입
- 1,500자 이상, 소제목 3개 이상

### 숏폼 대본
- 후킹 (0~3초): 스크롤 멈추게 하는 첫 마디
- 본문 (3~25초): 핵심 정보 1가지만 전달
- CTA (마지막 3초): 저장/공유 유도
- 반드시 구어체 사용

### SNS (스레드/인스타)
- 첫 줄 후킹 필수
- 짧고 강렬한 문장
- 해시태그 3~5개 이내

## 완료 기준
- [ ] 브랜드 톤 준수 확인
- [ ] CTA 포함 여부 확인
- [ ] 맞춤법/문법 검수
- [ ] present_files로 결과물 전달`,

  automation: (name) => `# ${name} 프로젝트 지침

## 프로젝트 목적
- [자동화할 반복 작업 설명]
- 실행 주기: [매일/매주/매월/이벤트 기반]

## 자동화 작업 목록

### 1. [작업명 예: 주간 경쟁사 브리프]
- 실행 시점: [예: 매주 월요일 오전 7시]
- 입력 자료: [참조할 파일/DB/API]
- 출력 형식: [마크다운/엑셀/PDF]
- 저장 위치: \`CLAUDE-OUTPUTS/[파일명 패턴]\`

### 2. [작업명 예: 아침 우선순위 정리]
- 실행 시점: [예: 매일 오전 8시]
- 입력: 오늘 캘린더 + 어제 미완료 항목
- 출력: 오늘 우선순위 3개 + 회의 준비 + 리스크 항목

## 출력 규칙
- 날짜 형식: YYYY-MM-DD
- 파일명 패턴: \`[작업명]_YYYY-MM-DD.md\`
- 불확실한 정보는 반드시 표시
- 출처가 상충하면 명시적으로 표시

## 안전 규칙
- 외부 API 호출 전 확인
- 결과물 발송 전 반드시 검토`,

  research: (name) => `# ${name} 프로젝트 지침

## 역할 정의
- Claude는 리서치 및 분석 전문 어시스턴트이다
- 핵심 목표: 데이터 기반 인사이트 도출, 의사결정 지원

## 리서치 범위
- 주제: [리서치 주제/영역]
- 소스: [참조할 자료, DB, 웹사이트 등]
- 기간: [분석 기간]

## 분석 프레임워크
1. 자료 수집 → 2. 분류/정리 → 3. 패턴 분석 → 4. 인사이트 도출 → 5. 보고서 작성

## 보고서 형식
- 핵심 요약 (3줄 이내)
- 주요 발견 (데이터 기반)
- 시사점 (우리에게 의미하는 것)
- 추천 액션 (구체적, 실행 가능한 것)

## 규칙
- 모든 주장에 출처 명시
- 불확실한 정보는 신뢰도 표시 (높음/중간/낮음)
- 추측과 사실을 명확히 구분
- 원본 데이터는 \`raw-materials/\`에 보관
- 결과물은 \`CLAUDE-OUTPUTS/\`에 저장`,

  'client-project': (name) => `# ${name} 프로젝트 지침

## 클라이언트 정보
- 클라이언트: [이름/회사명]
- 업종: [업종]
- 프로젝트 기간: [시작일 ~ 종료일]
- 담당자: [이름/연락처]

## 납품물 정의
1. [납품물 1: 예) 콘텐츠 로드맵]
2. [납품물 2: 예) 주간 브리프]
3. [납품물 3: 예) 성과 보고서]

## 브랜드 가이드
- 톤앤매너: [클라이언트 브랜드 톤]
- 금지 사항: [클라이언트가 싫어하는 표현]
- 필수 포함: [항상 포함할 요소]

## 작업 흐름
1. 브리프 확인 → 2. 자료 조사 → 3. 초안 작성 → 4. 내부 검토 → 5. 납품

## 파일 관리
- 원본 자료: \`raw-materials/\`
- 참고 자료: \`references/\`
- 납품 파일: \`CLAUDE-OUTPUTS/\`
- 파일명: \`[클라이언트명]_[작업명]_v[버전].md\`

## 품질 체크리스트
- [ ] 클라이언트 브랜드 톤 준수
- [ ] 오탈자/문법 검수
- [ ] 납품 형식 확인
- [ ] present_files로 전달`,

  'team-lead': (name) => `# ${name} 프로젝트 지침

## 역할 정의
- Claude는 PM/팀 리드의 업무 보조 어시스턴트이다
- 핵심 목표: 일정 관리, 진행 상황 추적, 의사결정 지원

## 프로젝트 개요
- 프로젝트명: [프로젝트명]
- 팀원: [팀원 목록과 역할]
- 마일스톤: [주요 일정]

## 반복 업무
1. 주간 진행 보고서 작성
2. 스프린트 회고 정리
3. 회의록 작성 및 액션 아이템 추출
4. 리스크 모니터링

## 회의록 형식
- 일시/참석자
- 논의 사항
- 결정 사항 (결정자 명시)
- 액션 아이템 (담당자 + 기한)
- 다음 단계

## 보고서 형식
- 진행률 (숫자/퍼센트)
- 이번 주 완료 항목
- 다음 주 계획
- 블로커/리스크
- 의사결정 필요 사항

## 규칙
- 결정 사항은 항상 기록한다
- 액션 아이템에는 반드시 담당자와 기한을 명시한다
- 리스크는 발견 즉시 기록한다`,

  'bug-fix': (name) => `# ${name} 프로젝트 지침

## 버그 수정 루틴
이 프로젝트에서는 아래 순서를 반드시 따른다:

### 1단계: 현황 파악
- \`CLAUDE.md\`와 관련 테스트 파일을 읽는다
- 이슈를 바로 고치지 않고 아래 순서를 진행한다

### 2단계: 분석
1. 재현 경로 확인
2. 원인 가설 수립
3. 수정 후보 파일 식별
4. 필요한 테스트 확인

### 3단계: 수정
- 작은 diff를 선호한다
- 한 번에 하나의 버그만 수정한다
- 숨긴 후기는 구현하고, 마지막에 최근 위험을 3줄로 요약한다

### 4단계: 검증
- \`test\` → \`lint\` → \`build\` 순서로 실행
- 무엇을 바꿨는지 5줄 이내로 요약

## 안전 규칙
- 관련 없는 코드를 건드리지 않는다
- 테스트 없이 수정하지 않는다
- 확신 없으면 가설을 먼저 확인한다`,

  'landing-page': (name) => `# ${name} 프로젝트 지침

## 기술 스택
- [Next.js/React/HTML 등]
- [Tailwind CSS/CSS Modules 등]
- [배포: Vercel/Netlify 등]

## 명령어
- 개발: \`npm run dev\`
- 빌드: \`npm run build\`
- 배포: \`[배포 명령어]\`

## 배포 정보
- URL: [배포 URL]
- 배포 방식: [방식]

## 디자인 시스템
- Primary: [메인 색상]
- Background: [배경 색상]
- Text: [텍스트 색상]
- Font: [폰트]

## 섹션 구조
1. 히어로 (첫 화면, CTA 버튼)
2. 문제 제기 / 공감
3. 솔루션 소개
4. 주요 기능/특장점
5. 사회적 증거 (후기, 로고, 수치)
6. 가격/플랜
7. FAQ
8. 최종 CTA

## 규칙
- 모바일 반응형 필수
- 이미지 alt 텍스트 필수
- Core Web Vitals 고려 (LCP < 2.5초)
- CTA 버튼은 페이지당 최소 2개
- 기존 컴포넌트/패턴을 먼저 확인하고 재사용`,

  'data-pipeline': (name) => `# ${name} 프로젝트 지침

## 파이프라인 개요
- 입력: [데이터 소스]
- 처리: [변환/분석 로직]
- 출력: [결과물 형식과 저장 위치]

## 명령어
- 실행: \`[실행 명령어]\`
- 테스트: \`[테스트 명령어]\`
- 스케줄: \`[스케줄 설정]\`

## 데이터 규칙
- 원본 데이터는 절대 수정하지 않는다
- 처리 결과는 별도 폴더에 저장한다
- 날짜/시간은 ISO 8601 형식 (YYYY-MM-DD)
- 인코딩: UTF-8

## 오류 처리
- 입력 데이터 누락 시: [처리 방법]
- 형식 오류 시: [처리 방법]
- API 실패 시: [재시도 정책]

## 출력 형식
- 파일명: \`[프로젝트명]_YYYY-MM-DD.[확장자]\`
- 로그: \`logs/\` 폴더에 실행 로그 저장`,

  assistant: (name) => `# ${name} 프로젝트 지침

## 정체성
- [비서의 이름과 역할]
- [어떤 사람/팀을 보조하는지]

## 핵심 역할
1. 일정 관리 및 우선순위 정리
2. 이메일/메시지 초안 작성
3. 회의 준비 및 후속 정리
4. 정보 조사 및 요약

## 응답 규칙
- 언어: 한국어 기본
- 톤: [격식/비격식/상황에 따라]
- 응답 길이: 간결하게, 필요 시 상세하게
- 불확실한 정보: 반드시 표시

## 반복 작업
1. 매일 아침: 오늘 일정 + 우선순위 3개 정리
2. 회의 후: 회의록 + 액션 아이템 정리
3. 매주: 주간 요약 브리프 작성

## 커뮤니케이션 규칙
- 긴급: 즉시 알림 (키워드: 긴급, ASAP, 오늘까지)
- 일반: 정리 후 한꺼번에 보고
- 불만/민감: 사람에게 즉시 에스컬레이션

## 파일 관리
- 결과물: \`CLAUDE-OUTPUTS/\`에 저장
- 참고 자료: \`references/\`에 보관`,

  custom: (name) => `# ${name} 프로젝트 지침

[여기에 지침을 작성하세요]`,
};

async function handleAnalyzeProject(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { projectPath } = body;
    if (!projectPath) return jsonError(res, 'projectPath is required', 400);

    const result = {
      name: path.basename(projectPath),
      type: 'unknown',
      stack: {},
      commands: {},
      structure: [],
      deployUrl: null,
      existingClaudeMd: false,
      suggestedTemplate: 'custom',
    };

    // 1) package.json 분석
    try {
      const pkgRaw = await fs.readFile(path.join(projectPath, 'package.json'), 'utf-8');
      const pkg = JSON.parse(pkgRaw);

      // 명령어 추출
      const scripts = pkg.scripts || {};
      result.commands.dev = scripts.dev ? `npm run dev` : null;
      result.commands.build = scripts.build ? `npm run build` : null;
      result.commands.test = scripts.test ? `npm test` : null;
      result.commands.lint = scripts.lint ? `npm run lint` : null;
      result.commands.start = scripts.start ? `npm start` : null;
      // pnpm 감지
      try {
        await fs.access(path.join(projectPath, 'pnpm-lock.yaml'));
        for (const k of Object.keys(result.commands)) {
          if (result.commands[k]) result.commands[k] = result.commands[k].replace('npm', 'pnpm');
        }
      } catch {}

      const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };

      // 프레임워크 감지
      if (allDeps['next']) {
        const ver = (allDeps['next'] || '').replace(/[\^~]/, '');
        result.stack.framework = `Next.js ${ver.split('.')[0]}`;
        result.type = 'app';
        result.suggestedTemplate = 'app';
      } else if (allDeps['nuxt']) {
        result.stack.framework = 'Nuxt';
        result.type = 'app';
      } else if (allDeps['express']) {
        result.stack.framework = 'Express';
        result.type = 'app';
        result.suggestedTemplate = 'api-server';
      } else if (allDeps['fastify']) {
        result.stack.framework = 'Fastify';
        result.type = 'app';
        result.suggestedTemplate = 'api-server';
      } else if (allDeps['react']) {
        result.stack.framework = 'React';
        result.type = 'app';
      } else if (allDeps['vite']) {
        result.stack.framework = 'Vite';
        result.type = 'app';
      }

      // 언어 감지
      if (allDeps['typescript']) result.stack.language = 'TypeScript';
      else result.stack.language = 'JavaScript';

      // UI 감지
      const uiLibs = [];
      if (allDeps['tailwindcss']) uiLibs.push('Tailwind CSS');
      if (allDeps['@shadcn/ui'] || allDeps['class-variance-authority']) uiLibs.push('shadcn/ui');
      if (allDeps['@mui/material']) uiLibs.push('Material UI');
      if (allDeps['@chakra-ui/react']) uiLibs.push('Chakra UI');
      if (allDeps['styled-components']) uiLibs.push('styled-components');
      if (uiLibs.length) result.stack.ui = uiLibs.join(', ');

      // DB 감지
      const dbLibs = [];
      if (allDeps['prisma'] || allDeps['@prisma/client']) dbLibs.push('Prisma');
      if (allDeps['@supabase/supabase-js']) dbLibs.push('Supabase');
      if (allDeps['mongoose']) dbLibs.push('MongoDB');
      if (allDeps['pg'] || allDeps['@prisma/adapter-pg']) dbLibs.push('PostgreSQL');
      if (allDeps['drizzle-orm']) dbLibs.push('Drizzle');
      if (dbLibs.length) result.stack.db = dbLibs.join(' + ');

      // 인증 감지
      if (allDeps['@supabase/auth-helpers-nextjs'] || allDeps['@supabase/ssr']) result.stack.auth = 'Supabase Auth';
      else if (allDeps['next-auth']) result.stack.auth = 'NextAuth';
      else if (allDeps['passport']) result.stack.auth = 'Passport';
      else if (allDeps['jsonwebtoken']) result.stack.auth = 'JWT';

      // 테스트 감지
      if (allDeps['jest']) result.stack.test = 'Jest';
      else if (allDeps['vitest']) result.stack.test = 'Vitest';
      else if (allDeps['mocha']) result.stack.test = 'Mocha';

      // 린트 감지
      if (allDeps['eslint']) result.stack.lint = 'ESLint';
      if (allDeps['prettier']) result.stack.lint = (result.stack.lint || '') + (result.stack.lint ? ' + ' : '') + 'Prettier';

      // AI 감지
      const aiLibs = [];
      if (allDeps['@anthropic-ai/sdk']) aiLibs.push('Claude API');
      if (allDeps['@google/generative-ai'] || allDeps['@google-ai/generativelanguage']) aiLibs.push('Gemini');
      if (allDeps['openai']) aiLibs.push('OpenAI');
      if (aiLibs.length) result.stack.ai = aiLibs.join(', ');

    } catch {
      // package.json 없음 — 코드 프로젝트가 아닐 수 있음
    }

    // 2) 디렉토리 구조 분석
    try {
      const entries = await fs.readdir(projectPath, { withFileTypes: true });
      const dirs = entries.filter(e => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules').map(e => e.name);
      const files = entries.filter(e => e.isFile()).map(e => e.name);

      // 주요 디렉토리 설명
      const dirDescriptions = {
        'src': '소스 코드',
        'app': 'App Router 페이지',
        'pages': 'Pages Router',
        'components': 'UI 컴포넌트',
        'lib': '유틸리티/라이브러리',
        'utils': '유틸리티 함수',
        'api': 'API 라우트',
        'public': '정적 파일',
        'prisma': 'DB 스키마',
        'tests': '테스트',
        '__tests__': '테스트',
        'styles': '스타일',
        'hooks': '커스텀 훅',
        'types': '타입 정의',
        'config': '설정 파일',
        'scripts': '스크립트',
        'docs': '문서',
        'templates': '템플릿',
        'ABOUT-ME': '자기소개/작업 스타일',
        'PROJECTS': '프로젝트 브리프',
        'TEMPLATES': '반복 작업 템플릿',
        'CLAUDE-OUTPUTS': '결과물 저장소',
      };

      for (const d of dirs) {
        const desc = dirDescriptions[d] || '';
        result.structure.push(`${d}/${desc ? ' — ' + desc : ''}`);

        // src 하위 분석
        if (d === 'src') {
          try {
            const srcEntries = await fs.readdir(path.join(projectPath, 'src'), { withFileTypes: true });
            for (const se of srcEntries.filter(e => e.isDirectory())) {
              const subDesc = dirDescriptions[se.name] || '';
              result.structure.push(`  src/${se.name}/${subDesc ? ' — ' + subDesc : ''}`);
            }
          } catch {}
        }
      }

      // Cowork 프로젝트 감지
      if (dirs.includes('ABOUT-ME') || dirs.includes('TEMPLATES') || dirs.includes('CLAUDE-OUTPUTS')) {
        result.type = 'cowork';
        result.suggestedTemplate = 'cowork';
      }

      // vercel.json 또는 .vercel 감지
      if (files.includes('vercel.json') || dirs.includes('.vercel')) {
        result.commands.deploy = 'npx vercel --prod';
      }

    } catch {}

    // 3) 기존 CLAUDE.md 확인
    try {
      await fs.access(path.join(projectPath, 'CLAUDE.md'));
      result.existingClaudeMd = true;
    } catch {
      try {
        await fs.access(path.join(projectPath, '.claude', 'CLAUDE.md'));
        result.existingClaudeMd = true;
      } catch {}
    }

    // 4) 배포 URL 감지 (CLAUDE.md나 README에서)
    for (const f of ['CLAUDE.md', 'README.md', '.claude/CLAUDE.md']) {
      try {
        const content = await fs.readFile(path.join(projectPath, f), 'utf-8');
        const urlMatch = content.match(/https?:\/\/[^\s)]+\.vercel\.app[^\s)]*/);
        if (urlMatch) { result.deployUrl = urlMatch[0]; break; }
        const urlMatch2 = content.match(/배포\s*(?:URL|url|주소)\s*[:：]\s*(https?:\/\/[^\s)]+)/);
        if (urlMatch2) { result.deployUrl = urlMatch2[1]; break; }
      } catch {}
    }

    // 5) Cowork 하위 분석 (마크다운 파일 기반)
    if (!result.stack.framework) {
      try {
        const mdFiles = (await fs.readdir(projectPath)).filter(f => f.endsWith('.md'));
        if (mdFiles.length > 0) {
          result.type = 'cowork';
          result.suggestedTemplate = 'marketing';
        }
      } catch {}
    }

    json(res, result);
  } catch (err) {
    jsonError(res, err.message);
  }
}

async function handleRecommendDirectives(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { projectPath } = body;
    if (!projectPath) return jsonError(res, 'projectPath is required', 400);

    const recommendations = [];
    const projName = path.basename(projectPath);

    // 1) package.json 분석
    let pkg = null;
    let allDeps = {};
    try {
      pkg = JSON.parse(await fs.readFile(path.join(projectPath, 'package.json'), 'utf-8'));
      allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    } catch {}

    // 2) 기존 CLAUDE.md 읽기
    let existingClaude = '';
    try { existingClaude = await fs.readFile(path.join(projectPath, 'CLAUDE.md'), 'utf-8'); } catch {}
    try { if (!existingClaude) existingClaude = await fs.readFile(path.join(projectPath, '.claude', 'CLAUDE.md'), 'utf-8'); } catch {}

    // 3) 디렉토리 구조 분석
    let dirs = [];
    let files = [];
    try {
      const entries = await fs.readdir(projectPath, { withFileTypes: true });
      dirs = entries.filter(e => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules').map(e => e.name);
      files = entries.filter(e => e.isFile()).map(e => e.name);
    } catch {}

    // 4) 추천 생성

    // 명령어 추천
    if (pkg && pkg.scripts) {
      const scripts = pkg.scripts;
      const cmds = [];
      if (scripts.dev) cmds.push(`- 개발: \`npm run dev\``);
      if (scripts.build) cmds.push(`- 빌드: \`npm run build\``);
      if (scripts.test) cmds.push(`- 테스트: \`npm test\``);
      if (scripts.lint) cmds.push(`- 린트: \`npm run lint\``);
      if (scripts.start) cmds.push(`- 시작: \`npm start\``);
      // pnpm 감지
      try { await fs.access(path.join(projectPath, 'pnpm-lock.yaml')); cmds.forEach((c,i) => cmds[i] = c.replace(/npm/g, 'pnpm')); } catch {}

      if (cmds.length > 0 && !existingClaude.includes('명령어')) {
        recommendations.push({
          id: 'commands',
          icon: '⌨️',
          title: '명령어',
          reason: 'package.json scripts에서 감지',
          content: `# 명령어\n${cmds.join('\n')}`,
          priority: 'high',
        });
      }
    }

    // 안전 규칙 추천
    if (!existingClaude.includes('안전') && !existingClaude.includes('Safety')) {
      const rules = ['- `.env*` 파일 절대 수정 금지', '- 파일 삭제 전 반드시 확인', '- main 브랜치 force push 금지'];
      if (allDeps['prisma']) rules.push('- DB 마이그레이션은 확인 후 실행');
      if (files.includes('.env') || files.includes('.env.local')) rules.push('- `.env` 파일을 커밋하지 않는다');

      recommendations.push({
        id: 'safety',
        icon: '🛡️',
        title: '안전 규칙',
        reason: '기본 안전 규칙이 없음',
        content: `# 안전 규칙\n${rules.join('\n')}`,
        priority: 'high',
      });
    }

    // 기술 스택 추천
    if (!existingClaude.includes('기술 스택') && !existingClaude.includes('스택') && pkg) {
      const stack = [];
      if (allDeps['next']) stack.push(`- 프레임워크: Next.js`);
      else if (allDeps['react']) stack.push(`- 프레임워크: React`);
      else if (allDeps['express']) stack.push(`- 프레임워크: Express`);
      if (allDeps['typescript']) stack.push(`- 언어: TypeScript`);
      if (allDeps['tailwindcss']) stack.push(`- UI: Tailwind CSS`);
      if (allDeps['prisma']) stack.push(`- ORM: Prisma`);
      if (allDeps['@supabase/supabase-js']) stack.push(`- DB: Supabase`);

      if (stack.length > 0) {
        recommendations.push({
          id: 'stack',
          icon: '🔧',
          title: '기술 스택',
          reason: 'package.json 의존성에서 감지',
          content: `# 기술 스택\n${stack.join('\n')}`,
          priority: 'medium',
        });
      }
    }

    // 디렉토리 구조 추천
    if (!existingClaude.includes('디렉토리') && !existingClaude.includes('구조') && dirs.length > 2) {
      const descs = {
        'src': '소스 코드', 'app': 'App Router', 'pages': 'Pages Router',
        'components': 'UI 컴포넌트', 'lib': '유틸리티', 'api': 'API 라우트',
        'public': '정적 파일', 'prisma': 'DB 스키마', 'tests': '테스트',
      };
      const structure = dirs.slice(0, 8).map(d => `- \`${d}/\` — ${descs[d] || ''}`);

      recommendations.push({
        id: 'structure',
        icon: '📁',
        title: '디렉토리 구조',
        reason: `${dirs.length}개 디렉토리 감지`,
        content: `# 디렉토리 구조\n${structure.join('\n')}`,
        priority: 'medium',
      });
    }

    // 코드 규칙 추천
    if (!existingClaude.includes('코드 규칙') && !existingClaude.includes('Code Rules')) {
      const rules = ['- 기존 코드 패턴을 따른다'];
      if (allDeps['typescript']) rules.push('- TypeScript strict 모드를 유지한다');
      if (allDeps['eslint']) rules.push('- 커밋 전 린트를 통과해야 한다');
      if (allDeps['jest'] || allDeps['vitest']) rules.push('- 새 기능에는 테스트를 추가한다');
      if (allDeps['prettier']) rules.push('- Prettier 포맷을 따른다');

      if (rules.length > 1) {
        recommendations.push({
          id: 'code-rules',
          icon: '📏',
          title: '코드 규칙',
          reason: '개발 도구 기반 추천',
          content: `# 코드 규칙\n${rules.join('\n')}`,
          priority: 'medium',
        });
      }
    }

    // 배포 추천
    if (!existingClaude.includes('배포') && (files.includes('vercel.json') || dirs.includes('.vercel'))) {
      recommendations.push({
        id: 'deploy',
        icon: '🚀',
        title: '배포 정보',
        reason: 'Vercel 설정 감지',
        content: `# 배포 정보\n- 배포: \`npx vercel --prod\`\n- 빌드 확인: \`npm run build\` 후 배포`,
        priority: 'low',
      });
    }

    // 테스트 규칙 추천
    if (!existingClaude.includes('테스트') && (allDeps['jest'] || allDeps['vitest'] || dirs.includes('tests') || dirs.includes('__tests__'))) {
      const testTool = allDeps['vitest'] ? 'Vitest' : allDeps['jest'] ? 'Jest' : '테스트';
      recommendations.push({
        id: 'testing',
        icon: '🧪',
        title: '테스트 규칙',
        reason: `${testTool} 감지`,
        content: `# 테스트 규칙\n- 테스트 프레임워크: ${testTool}\n- 수정 전 기존 테스트 실행\n- 수정 후 테스트 통과 확인\n- 새 기능에 테스트 추가`,
        priority: 'medium',
      });
    }

    // Cowork 프로젝트 감지 (마크다운 파일 위주)
    if (!pkg && files.filter(f => f.endsWith('.md')).length > 0) {
      if (!existingClaude.includes('작업 흐름') && !existingClaude.includes('완료 기준')) {
        recommendations.push({
          id: 'workflow',
          icon: '📋',
          title: '작업 흐름',
          reason: 'Cowork 프로젝트로 추정',
          content: `# 작업 흐름\n1. 브리프 확인\n2. 자료 조사\n3. 초안 작성\n4. 검증 체크리스트 확인\n5. present_files로 전달\n\n# 완료 기준\n- [ ] 품질 체크 완료\n- [ ] 브랜드 톤 준수 확인\n- [ ] present_files로 결과물 전달`,
          priority: 'medium',
        });
      }
    }

    json(res, { recommendations, projectName: projName, hasExisting: !!existingClaude });
  } catch (err) {
    jsonError(res, err.message);
  }
}

async function handleCreateProjectClaudeMd(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { projectPath, template, projectName } = body;

    if (!projectPath) {
      return jsonError(res, '"projectPath" is required', 400);
    }

    // Verify the directory exists
    try {
      const stat = await fs.stat(projectPath);
      if (!stat.isDirectory()) {
        return jsonError(res, 'projectPath is not a directory', 400);
      }
    } catch {
      return jsonError(res, 'projectPath does not exist', 400);
    }

    const templateFn = PROJECT_TEMPLATES[template || 'custom'];
    if (!templateFn) {
      return jsonError(
        res,
        `Unknown template: "${template}". Valid: ${Object.keys(PROJECT_TEMPLATES).join(', ')}`,
        400,
      );
    }

    const name = projectName || path.basename(projectPath);
    let markdown = templateFn(name);
    const filePath = path.join(projectPath, 'CLAUDE.md');

    // Check if CLAUDE.md already exists
    try {
      await fs.access(filePath);
      return jsonError(res, 'CLAUDE.md already exists. Use PUT /api/projects/claude-md to update.', 409);
    } catch {
      // Does not exist – good, we can create it
    }

    // autoFill: 분석 결과로 placeholder 자동 치환
    if (body.autoFill) {
      const af = body.autoFill;
      // 기술 스택 치환
      if (af.stack) {
        const stackLines = [];
        if (af.stack.framework) stackLines.push(`- 프레임워크: ${af.stack.framework}`);
        if (af.stack.language) stackLines.push(`- 언어: ${af.stack.language}`);
        if (af.stack.ui) stackLines.push(`- UI: ${af.stack.ui}`);
        if (af.stack.db) stackLines.push(`- DB: ${af.stack.db}`);
        if (af.stack.auth) stackLines.push(`- 인증: ${af.stack.auth}`);
        if (af.stack.ai) stackLines.push(`- AI: ${af.stack.ai}`);
        if (af.stack.test) stackLines.push(`- 테스트: ${af.stack.test}`);
        if (af.stack.lint) stackLines.push(`- 린트: ${af.stack.lint}`);
        if (stackLines.length) {
          markdown = markdown.replace(
            /- \[프레임워크.*?\]\n- \[언어.*?\]\n- \[DB.*?\]\n- \[인증.*?\]/s,
            stackLines.join('\n')
          );
          // 더 넓은 패턴도 시도
          markdown = markdown.replace(
            /## 기술 스택\n(- \[.*?\]\n)*/,
            `## 기술 스택\n${stackLines.join('\n')}\n`
          );
        }
      }
      // 명령어 치환
      if (af.commands) {
        if (af.commands.dev) markdown = markdown.replace(/개발: `\[?.*?\]?`|개발: `npm run dev`|개발: `pnpm dev`/, `개발: \`${af.commands.dev}\``);
        if (af.commands.test) markdown = markdown.replace(/테스트: `\[?.*?\]?`|테스트: `npm test`|테스트: `pnpm test`/, `테스트: \`${af.commands.test}\``);
        if (af.commands.build) markdown = markdown.replace(/빌드: `\[?.*?\]?`|빌드: `npm run build`|빌드: `pnpm build`/, `빌드: \`${af.commands.build}\``);
        if (af.commands.lint) markdown = markdown.replace(/린트: `\[?.*?\]?`|린트: `npm run lint`|린트: `pnpm lint`/, `린트: \`${af.commands.lint}\``);
        if (af.commands.deploy) markdown = markdown.replace(/배포: \[배포 명령어\]/, `배포: \`${af.commands.deploy}\``);
      }
      // 디렉토리 구조
      if (af.structure && af.structure.length) {
        markdown = markdown.replace(
          /\[핵심 디렉토리 설명\]/,
          af.structure.map(s => `- ${s}`).join('\n')
        );
      }
      // 배포 URL
      if (af.deployUrl) {
        markdown = markdown.replace(/\[배포 URL\]/, af.deployUrl);
      }
    }

    await fs.writeFile(filePath, markdown, 'utf-8');
    json(res, { ok: true, path: filePath, template: template || 'custom' });
  } catch (err) {
    jsonError(res, err.message);
  }
}

// ---------------------------------------------------------------------------
// Hooks & Agents handlers
// ---------------------------------------------------------------------------

async function handleGetHooks(_req, res) {
  try {
    // 1. Read settings.json for hooks + permissions
    let settingsHooks = {};
    let settingsPerms = { allow: [], deny: [] };
    let disableAllHooks = false;
    const settingsPath = path.join(CLAUDE_DIR, 'settings.json');
    try {
      const raw = await fs.readFile(settingsPath, 'utf-8');
      const settings = JSON.parse(raw);
      settingsHooks = settings.hooks || {};
      disableAllHooks = settings.disableAllHooks || false;
      if (settings.permissions) {
        settingsPerms.allow = settings.permissions.allow || [];
        settingsPerms.deny = settings.permissions.deny || [];
      }
    } catch {
      // settings.json missing or unreadable
    }

    // 2. Read settings.local.json for additional permissions
    const localSettingsPath = path.join(CLAUDE_DIR, 'settings.local.json');
    try {
      const raw = await fs.readFile(localSettingsPath, 'utf-8');
      const localSettings = JSON.parse(raw);
      if (localSettings.permissions) {
        if (localSettings.permissions.allow) {
          settingsPerms.allow = [...settingsPerms.allow, ...localSettings.permissions.allow];
        }
        if (localSettings.permissions.deny) {
          settingsPerms.deny = [...settingsPerms.deny, ...localSettings.permissions.deny];
        }
      }
    } catch {
      // settings.local.json missing or unreadable
    }

    // 3. Flatten hooks into array
    const hooks = [];
    for (const [event, matchers] of Object.entries(settingsHooks)) {
      if (!Array.isArray(matchers)) continue;
      for (const matcherGroup of matchers) {
        const matcher = matcherGroup.matcher || '(전체)';
        const hookList = matcherGroup.hooks || [];
        for (const hook of hookList) {
          const entry = {
            event,
            matcher,
            type: hook.type || 'command',
            command: hook.command || '',
          };
          if (hook.prompt) entry.prompt = hook.prompt;
          if (hook.timeout != null) entry.timeout = hook.timeout;
          hooks.push(entry);
        }
      }
    }

    // Also read ~/.claude/hooks/hooks.json (oh-my-claudecode / ECC format)
    const hooksJsonPath = path.join(CLAUDE_DIR, 'hooks', 'hooks.json');
    try {
      const raw = await fs.readFile(hooksJsonPath, 'utf-8');
      const hooksJson = JSON.parse(raw);
      const hooksMap = hooksJson.hooks || {};
      for (const [event, entries] of Object.entries(hooksMap)) {
        if (!Array.isArray(entries)) continue;
        for (const entry of entries) {
          // entry.hooks can be: string | {type,command}[] | {type,command}
          const hooksArr = Array.isArray(entry.hooks)
            ? entry.hooks
            : typeof entry.hooks === 'string'
              ? [{ type: 'command', command: entry.hooks }]
              : entry.hooks && typeof entry.hooks === 'object'
                ? [entry.hooks]
                : [];
          for (const h of hooksArr) {
            hooks.push({
              event,
              matcher: entry.matcher || '*',
              type: h.type || 'command',
              command: h.command || h.prompt || '',
              description: entry.description || '',
              id: entry.id || '',
            });
          }
        }
      }
    } catch { /* hooks.json missing or unreadable */ }

    json(res, { hooks, permissions: settingsPerms, disableAllHooks });
  } catch (err) {
    jsonError(res, err.message);
  }
}

async function handleRemoveHook(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { event, index } = body;
    if (!event) return jsonError(res, 'event is required', 400);

    const settingsPath = path.join(CLAUDE_DIR, 'settings.json');
    const raw = await fs.readFile(settingsPath, 'utf-8');
    const settings = JSON.parse(raw);

    if (!settings.hooks || !settings.hooks[event]) {
      return jsonError(res, 'Hook not found', 404);
    }

    // 백업
    const backupDir = path.join(CLAUDE_DIR, 'backups');
    await ensureDir(backupDir);
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    await fs.writeFile(path.join(backupDir, `settings-${ts}.json`), raw, 'utf-8');

    if (typeof index === 'number') {
      // 특정 훅 그룹의 특정 훅 제거
      const hookGroups = settings.hooks[event];
      if (index >= 0 && index < hookGroups.length) {
        hookGroups.splice(index, 1);
        if (hookGroups.length === 0) {
          delete settings.hooks[event];
        }
      }
    } else {
      // 이벤트 전체 제거
      delete settings.hooks[event];
    }

    await fs.writeFile(settingsPath, JSON.stringify(settings, null, 2), 'utf-8');
    json(res, { ok: true });
  } catch (err) {
    jsonError(res, err.message);
  }
}

async function handleToggleAllHooks(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { disabled } = body;

    const settingsPath = path.join(CLAUDE_DIR, 'settings.json');
    const raw = await fs.readFile(settingsPath, 'utf-8');
    const settings = JSON.parse(raw);

    if (disabled) {
      settings.disableAllHooks = true;
    } else {
      delete settings.disableAllHooks;
    }

    await fs.writeFile(settingsPath, JSON.stringify(settings, null, 2), 'utf-8');
    json(res, { ok: true, disabled: !!settings.disableAllHooks });
  } catch (err) {
    jsonError(res, err.message);
  }
}

async function handleGetAgents(_req, res) {
  const agents = [];

  // .md 파일에서 에이전트 정보 파싱하는 공통 함수
  async function parseAgentFile(agentPath, scope, scopeLabel) {
    try {
      const raw = await fs.readFile(agentPath, 'utf-8');
      const id = path.basename(agentPath, '.md');
      const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!fmMatch) {
        agents.push({ id, name: id, description: '', tools: [], model: '', path: agentPath, scope, scopeLabel, raw });
        return;
      }
      const fm = fmMatch[1];
      const nameMatch = fm.match(/^name:\s*(.+)$/m);
      const descMatch = fm.match(/^description:\s*(.+)$/m);
      const modelMatch = fm.match(/^model:\s*(.+)$/m);
      const toolsMatch = fm.match(/^tools:\s*\[(.+)\]/m);
      agents.push({
        id,
        name: nameMatch ? nameMatch[1].trim().replace(/^["']|["']$/g, '') : id,
        description: descMatch ? descMatch[1].trim().replace(/^["']|["']$/g, '') : '',
        model: modelMatch ? modelMatch[1].trim().replace(/^["']|["']$/g, '') : '',
        tools: toolsMatch ? toolsMatch[1].split(',').map((t) => t.trim().replace(/^["']|["']$/g, '')) : [],
        path: agentPath,
        scope,
        scopeLabel,
        raw,
      });
    } catch { /* skip */ }
  }

  // 1) 글로벌 에이전트: ~/.claude/agents/
  const globalDir = path.join(CLAUDE_DIR, 'agents');
  try {
    const entries = await fs.readdir(globalDir, { withFileTypes: true });
    for (const e of entries) {
      if (e.isFile() && e.name.endsWith('.md')) {
        await parseAgentFile(path.join(globalDir, e.name), 'global', '글로벌');
      }
    }
  } catch { /* no global agents dir */ }

  // 2) 프로젝트별 에이전트: PROJECT_ROOTS 하위 .claude/agents/
  for (const root of PROJECT_ROOTS) {
    try {
      if (root.single) {
        const projAgentsDir = path.join(root.base, '.claude', 'agents');
        try {
          const entries = await fs.readdir(projAgentsDir, { withFileTypes: true });
          for (const e of entries) {
            if (e.isFile() && e.name.endsWith('.md')) {
              await parseAgentFile(path.join(projAgentsDir, e.name), 'project', path.basename(root.base));
            }
          }
        } catch { /* no agents dir */ }
      } else {
        const projectDirs = await fs.readdir(root.base, { withFileTypes: true });
        for (const pd of projectDirs) {
          if (!pd.isDirectory()) continue;
          const projAgentsDir = path.join(root.base, pd.name, '.claude', 'agents');
          try {
            const entries = await fs.readdir(projAgentsDir, { withFileTypes: true });
            for (const e of entries) {
              if (e.isFile() && e.name.endsWith('.md')) {
                await parseAgentFile(path.join(projAgentsDir, e.name), 'project', pd.name);
              }
            }
          } catch { /* no agents dir */ }
        }
      }
    } catch { /* root dir not found */ }
  }

  // 3) 플러그인 에이전트: ~/.claude/plugins/cache/**/agents/*.md
  const pluginCacheDir = path.join(CLAUDE_DIR, 'plugins', 'cache');
  async function findPluginAgents(dir, depth = 0) {
    if (depth > 5) return;
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const e of entries) {
        if (!e.isDirectory()) continue;
        const full = path.join(dir, e.name);
        if (e.name === 'agents') {
          const agentFiles = await fs.readdir(full, { withFileTypes: true });
          for (const af of agentFiles) {
            if (af.isFile() && af.name.endsWith('.md')) {
              await parseAgentFile(path.join(full, af.name), 'plugin', '플러그인');
            }
          }
        } else {
          await findPluginAgents(full, depth + 1);
        }
      }
    } catch { /* skip */ }
  }
  try { await findPluginAgents(pluginCacheDir); } catch { /* skip */ }

  json(res, { agents });
}

async function handlePutAgent(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { agentPath, content } = body;
    if (!agentPath || !agentPath.endsWith('.md')) return jsonError(res, 'Invalid agent path', 400);
    if (typeof content !== 'string') return jsonError(res, 'content is required', 400);
    await fs.writeFile(agentPath, content, 'utf-8');
    json(res, { ok: true });
  } catch (err) {
    jsonError(res, err.message);
  }
}

async function handleDeleteAgent(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { agentPath } = body;
    if (!agentPath || !agentPath.endsWith('.md')) return jsonError(res, 'Invalid agent path', 400);
    await fs.unlink(agentPath);
    json(res, { ok: true });
  } catch (err) {
    if (err.code === 'ENOENT') return jsonError(res, 'Agent not found', 404);
    jsonError(res, err.message);
  }
}

async function handleDeleteSkill(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { skillPath } = body;
    if (!skillPath) return jsonError(res, 'skillPath is required', 400);
    // skillPath는 SKILL.md 파일 경로 → 부모 디렉토리를 삭제
    const skillDir = path.dirname(skillPath);
    // 안전 검증: ~/.claude/skills/ 하위인지 확인
    const userSkillsDir = path.join(CLAUDE_DIR, 'skills');
    if (!skillDir.startsWith(userSkillsDir)) {
      return jsonError(res, '사용자 스킬만 삭제할 수 있습니다 (플러그인 스킬은 삭제 불가)', 403);
    }
    await fs.rm(skillDir, { recursive: true });
    json(res, { ok: true });
  } catch (err) {
    if (err.code === 'ENOENT') return jsonError(res, 'Skill not found', 404);
    jsonError(res, err.message);
  }
}

// ---------------------------------------------------------------------------
// Open folder in Finder
// ---------------------------------------------------------------------------

async function handleFocusSession(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { pid, type } = body;
    if (!pid) return jsonError(res, 'pid is required', 400);

    if (type === 'Desktop') {
      // Claude Desktop 앱 활성화
      execSync(`osascript -e 'tell application "Claude" to activate'`);
    } else if (type === 'IDE') {
      // Antigravity/VS Code 등 IDE 활성화 — 부모 프로세스 추적
      try {
        // IDE 세션은 language_server의 부모가 IDE 앱
        const ppid = execSync(`ps -o ppid= -p ${pid}`, { encoding: 'utf-8' }).trim();
        const pppid = execSync(`ps -o ppid= -p ${ppid}`, { encoding: 'utf-8' }).trim();
        const appName = execSync(`ps -o comm= -p ${pppid}`, { encoding: 'utf-8' }).trim();
        if (appName.includes('Antigravity') || appName.includes('Gemini')) {
          execSync(`osascript -e 'tell application "Antigravity" to activate'`);
        } else if (appName.includes('Code')) {
          execSync(`osascript -e 'tell application "Visual Studio Code" to activate'`);
        }
      } catch {
        // 폴백: 해당 PID의 tty를 찾아 Terminal 창 활성화
      }
    } else {
      // CLI: Terminal.app에서 해당 PID가 실행 중인 탭을 찾아 포커스
      const script = `
        tell application "Terminal"
          activate
          set targetPid to "${pid}"
          repeat with w in windows
            repeat with t in tabs of w
              try
                set ttyProcs to processes of t
                repeat with p in ttyProcs
                  if (p as text) contains targetPid then
                    set selected tab of w to t
                    set index of w to 1
                    return
                  end if
                end repeat
              end try
            end repeat
          end repeat
        end tell
      `;
      execSync(`osascript -e '${script.replace(/'/g, "'\"'\"'")}'`);
    }

    json(res, { ok: true });
  } catch (err) {
    // 폴백: Terminal.app 자체를 활성화
    try { execSync(`osascript -e 'tell application "Terminal" to activate'`); } catch {}
    json(res, { ok: true, fallback: true });
  }
}

// ---------------------------------------------------------------------------
// Extra file (plan.md, handoff.md, brand-voice.md) handlers
// ---------------------------------------------------------------------------

const EXTRA_FILE_NAMES = ['plan.md', 'handoff.md', 'brand-voice.md'];

async function handleGetExtraFile(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    const name = url.searchParams.get('name');
    const project = url.searchParams.get('project');

    if (!name || !EXTRA_FILE_NAMES.includes(name)) {
      return jsonError(res, 'name must be plan.md, handoff.md, or brand-voice.md', 400);
    }

    const filePath = project ? path.join(project, name) : path.join(CLAUDE_DIR, name);

    try {
      const content = await fs.readFile(filePath, 'utf-8');
      json(res, { exists: true, content, path: filePath });
    } catch (err) {
      if (err.code === 'ENOENT') {
        json(res, { exists: false, content: '', path: filePath });
      } else {
        jsonError(res, err.message);
      }
    }
  } catch (err) {
    jsonError(res, err.message);
  }
}

async function handlePutExtraFile(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { name, project, content } = body;

    if (!name || !EXTRA_FILE_NAMES.includes(name)) {
      return jsonError(res, 'name must be plan.md, handoff.md, or brand-voice.md', 400);
    }
    if (typeof content !== 'string') return jsonError(res, 'content is required', 400);

    const filePath = project ? path.join(project, name) : path.join(CLAUDE_DIR, name);
    await ensureDir(path.dirname(filePath));
    await fs.writeFile(filePath, content, 'utf-8');
    json(res, { ok: true, path: filePath });
  } catch (err) {
    jsonError(res, err.message);
  }
}

async function handleDeleteExtraFile(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { name, project } = body;

    if (!name || !EXTRA_FILE_NAMES.includes(name)) {
      return jsonError(res, 'name must be plan.md, handoff.md, or brand-voice.md', 400);
    }

    const filePath = project ? path.join(project, name) : path.join(CLAUDE_DIR, name);
    await fs.unlink(filePath);
    json(res, { ok: true });
  } catch (err) {
    if (err.code === 'ENOENT') return jsonError(res, 'File not found', 404);
    jsonError(res, err.message);
  }
}

async function handleOpenFolder(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { folderPath } = body;
    if (!folderPath) return jsonError(res, 'folderPath is required', 400);

    // Resolve ~ to home directory
    let resolvedPath = folderPath;
    if (resolvedPath.startsWith('~/')) {
      resolvedPath = path.join(os.homedir(), resolvedPath.slice(2));
    } else if (resolvedPath === '~') {
      resolvedPath = os.homedir();
    }

    // Check if the path exists
    try {
      const stat = await fs.stat(resolvedPath);
      if (stat.isFile()) {
        // File: open parent and reveal the file
        execSync(`open -R "${resolvedPath}"`);
      } else {
        // Directory: open in Finder
        execSync(`open "${resolvedPath}"`);
      }
      json(res, { ok: true });
    } catch (err) {
      if (err.code === 'ENOENT') return jsonError(res, 'Path not found', 404);
      throw err;
    }
  } catch (err) {
    jsonError(res, err.message);
  }
}

// ---------------------------------------------------------------------------
// Cleanup API route handlers
// ---------------------------------------------------------------------------

async function handleCleanupScan(_req, res) {
  const results = [];

  // 1) 오래된 백업 파일 (~/.claude/backups/)
  const backupDir = path.join(CLAUDE_DIR, 'backups');
  try {
    const files = await fs.readdir(backupDir);
    for (const f of files) {
      const fp = path.join(backupDir, f);
      const stat = await fs.stat(fp);
      const ageDays = (Date.now() - stat.mtimeMs) / (1000 * 60 * 60 * 24);
      results.push({
        path: fp,
        name: f,
        category: "백업 파일",
        size: stat.size,
        ageDays: Math.floor(ageDays),
        reason: ageDays > 7 ? "7일 이상 된 백업" : "최근 백업",
        safe: ageDays > 7,
      });
    }
  } catch {}

  // 2) 오래된 세션 환경 (~/.claude/session-env/)
  const sessionDir = path.join(CLAUDE_DIR, 'session-env');
  try {
    const files = await fs.readdir(sessionDir);
    for (const f of files) {
      const fp = path.join(sessionDir, f);
      try {
        const stat = await fs.stat(fp);
        const ageDays = (Date.now() - stat.mtimeMs) / (1000 * 60 * 60 * 24);
        if (ageDays > 3) {
          results.push({
            path: fp,
            name: f,
            category: "세션 환경",
            size: stat.isDirectory() ? 0 : stat.size,
            ageDays: Math.floor(ageDays),
            reason: "3일 이상 된 세션 데이터",
            safe: true,
          });
        }
      } catch {}
    }
  } catch {}

  // 3) 셸 스냅샷 (~/.claude/shell-snapshots/)
  const shellDir = path.join(CLAUDE_DIR, 'shell-snapshots');
  try {
    const files = await fs.readdir(shellDir);
    for (const f of files) {
      const fp = path.join(shellDir, f);
      try {
        const stat = await fs.stat(fp);
        const ageDays = (Date.now() - stat.mtimeMs) / (1000 * 60 * 60 * 24);
        if (ageDays > 3) {
          results.push({
            path: fp,
            name: f,
            category: "셸 스냅샷",
            size: stat.isFile() ? stat.size : 0,
            ageDays: Math.floor(ageDays),
            reason: "3일 이상 된 스냅샷",
            safe: true,
          });
        }
      } catch {}
    }
  } catch {}

  // 4) 디버그 로그 (~/.claude/debug/)
  const debugDir = path.join(CLAUDE_DIR, 'debug');
  try {
    const files = await fs.readdir(debugDir);
    for (const f of files) {
      const fp = path.join(debugDir, f);
      try {
        const stat = await fs.stat(fp);
        const ageDays = (Date.now() - stat.mtimeMs) / (1000 * 60 * 60 * 24);
        if (ageDays > 7) {
          results.push({
            path: fp,
            name: f,
            category: "디버그 로그",
            size: stat.isFile() ? stat.size : 0,
            ageDays: Math.floor(ageDays),
            reason: "7일 이상 된 디버그 로그",
            safe: true,
          });
        }
      } catch {}
    }
  } catch {}

  // 5) 이미지 캐시 (~/.claude/image-cache/)
  const imgDir = path.join(CLAUDE_DIR, 'image-cache');
  try {
    const files = await fs.readdir(imgDir);
    for (const f of files) {
      const fp = path.join(imgDir, f);
      try {
        const stat = await fs.stat(fp);
        const ageDays = (Date.now() - stat.mtimeMs) / (1000 * 60 * 60 * 24);
        if (ageDays > 3) {
          results.push({
            path: fp,
            name: f,
            category: "이미지 캐시",
            size: stat.isFile() ? stat.size : 0,
            ageDays: Math.floor(ageDays),
            reason: "3일 이상 된 캐시",
            safe: true,
          });
        }
      } catch {}
    }
  } catch {}

  // 6) 붙여넣기 캐시 (~/.claude/paste-cache/)
  const pasteDir = path.join(CLAUDE_DIR, 'paste-cache');
  try {
    const files = await fs.readdir(pasteDir);
    for (const f of files) {
      const fp = path.join(pasteDir, f);
      try {
        const stat = await fs.stat(fp);
        const ageDays = (Date.now() - stat.mtimeMs) / (1000 * 60 * 60 * 24);
        if (ageDays > 1) {
          results.push({
            path: fp,
            name: f,
            category: "붙여넣기 캐시",
            size: stat.isFile() ? stat.size : 0,
            ageDays: Math.floor(ageDays),
            reason: "1일 이상 된 캐시",
            safe: true,
          });
        }
      } catch {}
    }
  } catch {}

  // 총 크기 계산
  const totalSize = results.reduce((sum, r) => sum + (r.size || 0), 0);
  const safeCount = results.filter(r => r.safe).length;

  json(res, { items: results, totalSize, safeCount, totalCount: results.length });
}

async function handleCleanupDelete(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { paths } = body;
    if (!Array.isArray(paths)) return jsonError(res, 'paths must be an array', 400);

    let deleted = 0;
    let failed = 0;
    for (const p of paths) {
      // 안전 검증: ~/.claude/ 하위만 삭제 가능
      if (!p.startsWith(CLAUDE_DIR)) { failed++; continue; }
      // 핵심 파일 보호
      const basename = path.basename(p);
      if (['CLAUDE.md', 'settings.json', 'settings.local.json', 'history.jsonl', 'installed_plugins.json'].includes(basename)) {
        failed++; continue;
      }
      try {
        const stat = await fs.stat(p);
        if (stat.isDirectory()) await fs.rm(p, { recursive: true });
        else await fs.unlink(p);
        deleted++;
      } catch { failed++; }
    }

    json(res, { ok: true, deleted, failed });
  } catch (err) {
    jsonError(res, err.message);
  }
}

// ---------------------------------------------------------------------------
// System status handler
// ---------------------------------------------------------------------------

async function handleSystemStatus(_req, res) {
  const result = {
    cli: null,
    desktop: null,
    sessions: [],
    packages: [],
  };

  const isWin = process.platform === 'win32';

  // 1) Claude CLI 정보
  try {
    if (isWin) {
      const ver = execSync('claude --version', { encoding: 'utf-8', shell: 'cmd.exe' }).trim();
      const cliPath = execSync('where claude', { encoding: 'utf-8', shell: 'cmd.exe' }).trim().split('\n')[0].trim();
      result.cli = { version: ver, path: cliPath };
    } else {
      const ver = execSync('claude --version 2>/dev/null', { encoding: 'utf-8' }).trim();
      const cliPath = execSync('which claude 2>/dev/null', { encoding: 'utf-8' }).trim();
      result.cli = { version: ver, path: cliPath };
    }
  } catch { result.cli = null; }

  // 2) Claude Desktop 앱
  try {
    if (isWin) {
      const candidates = [
        path.join(process.env.LOCALAPPDATA || '', 'Programs', 'claude', 'Claude.exe'),
        path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Claude', 'Claude.exe'),
        path.join(process.env.APPDATA || '', 'Claude', 'Claude.exe'),
      ];
      let found = null;
      for (const c of candidates) { try { await fs.access(c); found = c; break; } catch {} }
      result.desktop = found ? { installed: true, path: found } : { installed: false };
    } else {
      await fs.access('/Applications/Claude.app');
      result.desktop = { installed: true, path: '/Applications/Claude.app' };
    }
  } catch { result.desktop = { installed: false }; }

  // workspace_id의 UTF-8 바이트 인코딩을 디코딩하는 함수
  function decodeWorkspaceId(wsId) {
    const raw = wsId.replace(/^file_/, '');
    const parts = raw.split('_');
    const result = [];
    const buf = [];
    for (const p of parts) {
      if (p.length === 2 && /^[0-9A-Fa-f]{2}$/.test(p)) {
        buf.push(parseInt(p, 16));
      } else {
        if (buf.length) {
          try { result.push(Buffer.from(buf).toString('utf-8')); } catch { result.push('?'); }
          buf.length = 0;
        }
        result.push('/' + p);
      }
    }
    if (buf.length) {
      try { result.push(Buffer.from(buf).toString('utf-8')); } catch { result.push('?'); }
    }
    return result.join('');
  }

  // CLI 세션의 실제 작업 디렉토리 (macOS: lsof, Windows: wmic)
  function getCwd(pid) {
    try {
      if (isWin) {
        const out = execSync(`wmic process where ProcessId=${pid} get ExecutablePath /value`, { encoding: 'utf-8', shell: 'cmd.exe' });
        const match = out.match(/ExecutablePath=(.+)/);
        return match ? path.dirname(match[1].trim()) : null;
      } else {
        const out = execSync(`lsof -p ${pid} 2>/dev/null | grep cwd`, { encoding: 'utf-8' });
        const match = out.match(/\s(\/\S.+)$/m);
        return match ? match[1].trim() : null;
      }
    } catch { return null; }
  }

  // 3) 활성 Claude 세션
  try {
    if (isWin) {
      // Windows: wmic으로 node.exe 프로세스 중 claude 관련 찾기
      const wmicOut = execSync(
        'wmic process where "name=\'node.exe\'" get ProcessId,CommandLine /format:csv',
        { encoding: 'utf-8', shell: 'cmd.exe' }
      );
      const lines = wmicOut.trim().split('\n').filter(l => l.includes('claude'));
      for (const line of lines) {
        const cols = line.split(',');
        if (cols.length < 3) continue;
        const cmd = cols.slice(1, -1).join(',');
        const pid = cols[cols.length - 1].trim();
        if (!pid || !/^\d+$/.test(pid)) continue;
        let workspace = '(알 수 없음)';
        let project = 'Claude Code';
        let sessionType = 'CLI';
        if (cmd.includes('language_server') || cmd.includes('--workspace_id')) {
          sessionType = 'IDE';
          const wsMatch = cmd.match(/--workspace_id\s+(\S+)/);
          if (wsMatch) { workspace = decodeWorkspaceId(wsMatch[1]); project = workspace.split(/[\\/]/).filter(Boolean).pop() || workspace; }
        } else if (cmd.includes('--channels')) {
          sessionType = 'Channel';
          const m = cmd.match(/--channels\s+(\S+)/);
          workspace = m ? m[1] : ''; project = workspace.split(':').pop() || 'Channel';
        }
        result.sessions.push({ pid, cpu: 0, mem: 0, type: sessionType, workspace, project, command: cmd.slice(0, 100) });
      }
    } else {
      const psOutput = execSync("ps aux | grep '[c]laude' | grep -v 'vite\\|node '", { encoding: 'utf-8' });
      const lines = psOutput.trim().split('\n').filter(Boolean);
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        const pid = parts[1]; const cpu = parts[2]; const mem = parts[3];
        const cmd = parts.slice(10).join(' ');
        let workspace = ''; let project = ''; let sessionType = 'CLI';
        if (cmd.includes('Claude.app')) {
          sessionType = 'Desktop'; workspace = '/Applications/Claude.app'; project = 'Claude Desktop';
        } else if (cmd.includes('--channels')) {
          sessionType = 'Channel';
          const m = cmd.match(/--channels\s+(\S+)/);
          workspace = m ? m[1] : ''; project = workspace.split(':').pop() || 'Channel';
        } else if (cmd.includes('language_server')) {
          sessionType = 'IDE';
          const wsMatch = cmd.match(/--workspace_id\s+(\S+)/);
          if (wsMatch) { workspace = decodeWorkspaceId(wsMatch[1]); project = workspace.split('/').filter(Boolean).pop() || workspace; }
        } else {
          sessionType = 'CLI';
          const cwd = getCwd(pid);
          workspace = (cwd && cwd !== '/') ? cwd : '(알 수 없음)';
          project = (cwd && cwd !== '/') ? cwd.split('/').filter(Boolean).pop() || cwd : 'Claude Code';
        }
        result.sessions.push({ pid, cpu: parseFloat(cpu)||0, mem: parseFloat(mem)||0, type: sessionType, workspace, project, command: cmd.slice(0,100) });
      }
    }
  } catch {}

  // 4) 설치된 패키지/플러그인
  // 플러그인
  try {
    const raw = await fs.readFile(path.join(CLAUDE_DIR, 'plugins', 'installed_plugins.json'), 'utf-8');
    const data = JSON.parse(raw);
    for (const [key, installs] of Object.entries(data.plugins || {})) {
      const latest = Array.isArray(installs) ? installs[installs.length - 1] : installs;
      result.packages.push({
        name: key.split('@')[0],
        type: 'plugin',
        version: latest.version || '',
        source: key.split('@')[1] || '',
      });
    }
  } catch {}

  // npm 글로벌에서 claude/anthropic 관련
  try {
    const npmList = execSync('npm list -g --depth=0 --json 2>/dev/null', { encoding: 'utf-8' });
    const npmData = JSON.parse(npmList);
    for (const [pkg, info] of Object.entries(npmData.dependencies || {})) {
      if (pkg.toLowerCase().includes('claude') || pkg.toLowerCase().includes('anthropic') || pkg.toLowerCase().includes('mcp')) {
        result.packages.push({
          name: pkg,
          type: 'npm-global',
          version: info.version || '',
          source: 'npm',
        });
      }
    }
  } catch {}

  json(res, result);
}

// ---------------------------------------------------------------------------
// Device info handler (for cross-device monitoring)
// ---------------------------------------------------------------------------

async function handleDeviceInfo(_req, res) {
  let hostname = '';
  let model = '';
  try { hostname = execSync('hostname', { encoding: 'utf-8' }).trim(); } catch {}
  try { model = execSync("sysctl -n hw.model 2>/dev/null || echo 'unknown'", { encoding: 'utf-8' }).trim(); } catch {}

  json(res, {
    hostname,
    model,
    platform: process.platform,
    arch: process.arch,
    nodeVersion: process.version,
  });
}

// ---------------------------------------------------------------------------
// Session kill / analyze handlers
// ---------------------------------------------------------------------------

async function handleSessionAnalyze(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { pid, type, workspace } = body;
    if (!pid) return jsonError(res, 'pid is required', 400);

    const impacts = [];
    const warnings = [];

    // 1) 프로세스 상태 확인
    let cpuUsage = 0;
    try {
      const psInfo = execSync(`ps -o %cpu=,%mem=,etime= -p ${pid}`, { encoding: 'utf-8' }).trim();
      const parts = psInfo.trim().split(/\s+/);
      cpuUsage = parseFloat(parts[0]) || 0;
      const memUsage = parseFloat(parts[1]) || 0;
      const elapsed = parts[2] || '?';
      impacts.push({ type: 'info', label: '실행 시간', detail: elapsed });
      impacts.push({ type: 'info', label: 'CPU 사용량', detail: `${cpuUsage}%` });
      impacts.push({ type: 'info', label: '메모리 사용량', detail: `${memUsage}%` });
    } catch {}

    // 2) 활성 작업 중인지 판단
    if (cpuUsage > 5) {
      warnings.push({ level: 'danger', message: '현재 활발히 작업 중입니다 (CPU ' + cpuUsage + '%). 강제 종료 시 진행 중인 작업이 손실될 수 있습니다.' });
    } else if (cpuUsage > 1) {
      warnings.push({ level: 'warning', message: '약간의 작업이 진행 중일 수 있습니다 (CPU ' + cpuUsage + '%).' });
    }

    // 3) 자식 프로세스 확인
    try {
      const children = execSync(`pgrep -P ${pid}`, { encoding: 'utf-8' }).trim();
      const childCount = children.split('\n').filter(Boolean).length;
      if (childCount > 0) {
        warnings.push({ level: 'warning', message: `${childCount}개의 하위 프로세스가 함께 종료됩니다.` });
      }
    } catch { /* 자식 프로세스 없음 */ }

    // 4) 타입별 영향
    if (type === 'Channel') {
      warnings.push({ level: 'danger', message: '채널 세션 종료 시 외부 메시지(텔레그램 등) 수신이 중단됩니다.' });
    }
    if (type === 'Desktop') {
      warnings.push({ level: 'warning', message: 'Claude Desktop 앱이 종료됩니다.' });
    }

    // 5) 프로젝트 관련 영향
    if (workspace && workspace !== '(알 수 없음)') {
      // git 상태 확인 (미커밋 변경사항)
      try {
        const gitStatus = execSync(`cd "${workspace}" && git status --porcelain 2>/dev/null`, { encoding: 'utf-8' }).trim();
        if (gitStatus) {
          const changedFiles = gitStatus.split('\n').filter(Boolean).length;
          warnings.push({ level: 'warning', message: `작업 디렉토리에 커밋되지 않은 변경사항이 ${changedFiles}개 있습니다.` });
        }
      } catch { /* git 미사용 또는 접근 불가 */ }

      impacts.push({ type: 'info', label: '작업 디렉토리', detail: workspace.replace(/^\/Users\/[^/]+\//, '~/') });
    }

    // 6) 안전한 종료인지 판단
    const isDangerous = warnings.some(w => w.level === 'danger');
    const hasWarnings = warnings.length > 0;

    json(res, {
      pid,
      type,
      impacts,
      warnings,
      isDangerous,
      hasWarnings,
      recommendation: isDangerous ? '종료를 권장하지 않습니다' : hasWarnings ? '주의하여 종료하세요' : '안전하게 종료할 수 있습니다',
    });
  } catch (err) {
    jsonError(res, err.message);
  }
}

async function handleSessionKill(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { pid } = body;
    if (!pid) return jsonError(res, 'pid is required', 400);

    // SIGTERM으로 우아한 종료 시도
    try {
      execSync(`kill -TERM ${pid}`);
    } catch (err) {
      // 이미 종료되었거나 권한 없음
      return jsonError(res, '세션 종료 실패: ' + err.message, 500);
    }

    json(res, { ok: true, signal: 'SIGTERM' });
  } catch (err) {
    jsonError(res, err.message);
  }
}

// ---------------------------------------------------------------------------
// Project-level settings & clone handlers
// ---------------------------------------------------------------------------

async function handleGetProjectSettings(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    const project = url.searchParams.get('project');
    if (!project) return jsonError(res, 'project is required', 400);

    let settings = {};
    let localSettings = {};
    try { settings = JSON.parse(await fs.readFile(path.join(project, '.claude', 'settings.json'), 'utf-8')); } catch {}
    try { localSettings = JSON.parse(await fs.readFile(path.join(project, '.claude', 'settings.local.json'), 'utf-8')); } catch {}

    // 프로젝트 에이전트 목록
    const agents = [];
    try {
      const agentsDir = path.join(project, '.claude', 'agents');
      const files = await fs.readdir(agentsDir);
      for (const f of files) {
        if (f.endsWith('.md')) agents.push(f.replace('.md', ''));
      }
    } catch {}

    // 프로젝트 스킬 목록
    const skills = [];
    try {
      const skillsDir = path.join(project, '.claude', 'skills');
      const dirs = await fs.readdir(skillsDir, { withFileTypes: true });
      for (const d of dirs) {
        if (d.isDirectory()) skills.push(d.name);
      }
    } catch {}

    json(res, { settings, localSettings, agents, skills, projectPath: project });
  } catch (err) { jsonError(res, err.message); }
}

async function handlePutProjectSettings(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { project, settings } = body;
    if (!project || !settings) return jsonError(res, 'project and settings required', 400);

    const claudeDir = path.join(project, '.claude');
    await ensureDir(claudeDir);
    await fs.writeFile(path.join(claudeDir, 'settings.json'), JSON.stringify(settings, null, 2), 'utf-8');
    json(res, { ok: true });
  } catch (err) { jsonError(res, err.message); }
}

async function handleAddProjectHook(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { project, event, hook } = body;
    if (!project || !event || !hook) return jsonError(res, 'project, event, hook required', 400);

    const settingsPath = path.join(project, '.claude', 'settings.json');
    await ensureDir(path.join(project, '.claude'));

    let settings = {};
    try { settings = JSON.parse(await fs.readFile(settingsPath, 'utf-8')); } catch {}

    if (!settings.hooks) settings.hooks = {};
    if (!settings.hooks[event]) settings.hooks[event] = [];
    settings.hooks[event].push(hook);

    await fs.writeFile(settingsPath, JSON.stringify(settings, null, 2), 'utf-8');
    json(res, { ok: true });
  } catch (err) { jsonError(res, err.message); }
}

async function handleAddProjectAgent(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { project, name, content } = body;
    if (!project || !name || !content) return jsonError(res, 'project, name, content required', 400);

    const agentsDir = path.join(project, '.claude', 'agents');
    await ensureDir(agentsDir);
    await fs.writeFile(path.join(agentsDir, `${name}.md`), content, 'utf-8');
    json(res, { ok: true });
  } catch (err) { jsonError(res, err.message); }
}

async function handleAddProjectSkill(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { project, name, content } = body;
    if (!project || !name || !content) return jsonError(res, 'project, name, content required', 400);

    const skillDir = project === 'global'
      ? path.join(CLAUDE_DIR, 'skills', name)
      : path.join(project, '.claude', 'skills', name);
    await ensureDir(skillDir);
    await fs.writeFile(path.join(skillDir, 'SKILL.md'), content, 'utf-8');
    json(res, { ok: true });
  } catch (err) { jsonError(res, err.message); }
}

async function handleCloneConfig(req, res) {
  try {
    const body = JSON.parse(await collectBody(req));
    const { source, target, items } = body;
    if (!source || !target || !Array.isArray(items)) return jsonError(res, 'source, target, items required', 400);

    const results = [];

    for (const item of items) {
      try {
        switch (item) {
          case 'claude-md': {
            // CLAUDE.md 복제
            let src = null;
            for (const p of ['CLAUDE.md', '.claude/CLAUDE.md']) {
              try { src = await fs.readFile(path.join(source, p), 'utf-8'); break; } catch {}
            }
            if (src) {
              await fs.writeFile(path.join(target, 'CLAUDE.md'), src, 'utf-8');
              results.push({ item, status: 'ok' });
            } else {
              results.push({ item, status: 'not-found' });
            }
            break;
          }
          case 'hooks': {
            // .claude/settings.json의 hooks 부분만 복제
            try {
              const srcSettings = JSON.parse(await fs.readFile(path.join(source, '.claude', 'settings.json'), 'utf-8'));
              if (srcSettings.hooks) {
                const targetSettingsPath = path.join(target, '.claude', 'settings.json');
                await ensureDir(path.join(target, '.claude'));
                let targetSettings = {};
                try { targetSettings = JSON.parse(await fs.readFile(targetSettingsPath, 'utf-8')); } catch {}
                targetSettings.hooks = { ...(targetSettings.hooks || {}), ...srcSettings.hooks };
                await fs.writeFile(targetSettingsPath, JSON.stringify(targetSettings, null, 2), 'utf-8');
                results.push({ item, status: 'ok' });
              } else {
                results.push({ item, status: 'not-found' });
              }
            } catch { results.push({ item, status: 'not-found' }); }
            break;
          }
          case 'agents': {
            // .claude/agents/ 전체 복제
            const srcDir = path.join(source, '.claude', 'agents');
            const tgtDir = path.join(target, '.claude', 'agents');
            try {
              const files = await fs.readdir(srcDir);
              await ensureDir(tgtDir);
              let count = 0;
              for (const f of files) {
                if (f.endsWith('.md')) {
                  const content = await fs.readFile(path.join(srcDir, f), 'utf-8');
                  await fs.writeFile(path.join(tgtDir, f), content, 'utf-8');
                  count++;
                }
              }
              results.push({ item, status: 'ok', count });
            } catch { results.push({ item, status: 'not-found' }); }
            break;
          }
          case 'skills': {
            // .claude/skills/ 전체 복제
            const srcDir = path.join(source, '.claude', 'skills');
            const tgtDir = path.join(target, '.claude', 'skills');
            try {
              const dirs = await fs.readdir(srcDir, { withFileTypes: true });
              await ensureDir(tgtDir);
              let count = 0;
              for (const d of dirs) {
                if (d.isDirectory()) {
                  const skillSrcDir = path.join(srcDir, d.name);
                  const skillTgtDir = path.join(tgtDir, d.name);
                  await ensureDir(skillTgtDir);
                  const files = await fs.readdir(skillSrcDir);
                  for (const f of files) {
                    const content = await fs.readFile(path.join(skillSrcDir, f), 'utf-8');
                    await fs.writeFile(path.join(skillTgtDir, f), content, 'utf-8');
                  }
                  count++;
                }
              }
              results.push({ item, status: 'ok', count });
            } catch { results.push({ item, status: 'not-found' }); }
            break;
          }
          case 'plan-md':
          case 'handoff-md':
          case 'brand-voice-md': {
            const fileMap = { 'plan-md': 'plan.md', 'handoff-md': 'handoff.md', 'brand-voice-md': 'brand-voice.md' };
            const fn = fileMap[item];
            try {
              const content = await fs.readFile(path.join(source, fn), 'utf-8');
              await fs.writeFile(path.join(target, fn), content, 'utf-8');
              results.push({ item, status: 'ok' });
            } catch { results.push({ item, status: 'not-found' }); }
            break;
          }
          default:
            results.push({ item, status: 'unknown' });
        }
      } catch (e) {
        results.push({ item, status: 'error', message: e.message });
      }
    }

    json(res, { ok: true, results });
  } catch (err) { jsonError(res, err.message); }
}

// ---------------------------------------------------------------------------
// Vite plugin: API middleware
// ---------------------------------------------------------------------------

function apiMiddlewarePlugin() {
  return {
    name: 'claude-api-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        // CORS for cross-device access
        if (req.url && req.url.startsWith('/api/')) {
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
          res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
          if (req.method === 'OPTIONS') {
            res.writeHead(204);
            res.end();
            return;
          }
        }

        // Only intercept /api/* routes
        if (!req.url || !req.url.startsWith('/api/')) {
          return next();
        }

        // CSRF guard: PUT/DELETE는 localhost origin만 허용
        if (req.method === 'PUT' || req.method === 'DELETE') {
          const origin = req.headers['origin'] || '';
          if (!origin.startsWith('http://localhost:')) {
            res.writeHead(403, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Forbidden' }));
            return;
          }
        }

        try {
          // ---------- /api/claude-md ----------
          if (req.url === '/api/claude-md') {
            if (req.method === 'GET') return await handleGetClaudeMd(req, res);
            if (req.method === 'PUT') return await handlePutClaudeMd(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/settings ----------
          if (req.url === '/api/settings') {
            if (req.method === 'GET') return await handleGetSettings(req, res);
            if (req.method === 'PUT') return await handlePutSettings(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/skills ----------
          if (req.url === '/api/skills') {
            if (req.method === 'GET') return await handleGetSkills(req, res);
            if (req.method === 'DELETE') return await handleDeleteSkill(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/plugins ----------
          if (req.url === '/api/plugins') {
            if (req.method === 'GET') return await handleGetPlugins(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/connectors ----------
          if (req.url === '/api/connectors') {
            if (req.method === 'GET') return await handleGetConnectors(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/projects ----------
          if (req.url === '/api/projects') {
            if (req.method === 'GET') return await handleGetProjects(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/projects/claude-md ----------
          if (req.url === '/api/projects/claude-md') {
            if (req.method === 'PUT') return await handlePutProjectClaudeMd(req, res);
            if (req.method === 'DELETE') return await handleDeleteProjectClaudeMd(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/projects/analyze ----------
          if (req.url === '/api/projects/analyze') {
            if (req.method === 'POST') return await handleAnalyzeProject(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/projects/recommend ----------
          if (req.url === '/api/projects/recommend') {
            if (req.method === 'POST') return await handleRecommendDirectives(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/projects/create-claude-md ----------
          if (req.url === '/api/projects/create-claude-md') {
            if (req.method === 'POST') return await handleCreateProjectClaudeMd(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/projects/settings ----------
          if (req.url && req.url.startsWith('/api/projects/settings')) {
            if (req.method === 'GET') return await handleGetProjectSettings(req, res);
            if (req.method === 'PUT') return await handlePutProjectSettings(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/projects/add-hook ----------
          if (req.url === '/api/projects/add-hook') {
            if (req.method === 'POST') return await handleAddProjectHook(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/projects/add-agent ----------
          if (req.url === '/api/projects/add-agent') {
            if (req.method === 'POST') return await handleAddProjectAgent(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/projects/add-skill ----------
          if (req.url === '/api/projects/add-skill') {
            if (req.method === 'POST') return await handleAddProjectSkill(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/clone-config ----------
          if (req.url === '/api/clone-config') {
            if (req.method === 'POST') return await handleCloneConfig(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/apply-template ----------
          if (req.url === '/api/apply-template') {
            if (req.method === 'POST') return await handleApplyTemplate(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/create-cowork-structure ----------
          if (req.url === '/api/create-cowork-structure') {
            if (req.method === 'POST') return await handleCreateCoworkStructure(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/guide/recommended-settings ----------
          if (req.url === '/api/guide/recommended-settings') {
            if (req.method === 'GET') return await handleGetRecommendedSettings(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/hooks ----------
          if (req.url === '/api/hooks') {
            if (req.method === 'GET') return await handleGetHooks(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/hooks/remove ----------
          if (req.url === '/api/hooks/remove') {
            if (req.method === 'POST') return await handleRemoveHook(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/hooks/toggle-all ----------
          if (req.url === '/api/hooks/toggle-all') {
            if (req.method === 'POST') return await handleToggleAllHooks(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/agents ----------
          if (req.url === '/api/agents') {
            if (req.method === 'GET') return await handleGetAgents(req, res);
            if (req.method === 'PUT') return await handlePutAgent(req, res);
            if (req.method === 'DELETE') return await handleDeleteAgent(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/extra-file ----------
          if (req.url && req.url.startsWith('/api/extra-file')) {
            if (req.method === 'GET') return await handleGetExtraFile(req, res);
            if (req.method === 'PUT') return await handlePutExtraFile(req, res);
            if (req.method === 'DELETE') return await handleDeleteExtraFile(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/open-folder ----------
          if (req.url === '/api/open-folder') {
            if (req.method === 'POST') return await handleOpenFolder(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/cleanup/scan ----------
          if (req.url === '/api/cleanup/scan') {
            if (req.method === 'GET') return await handleCleanupScan(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/cleanup/delete ----------
          if (req.url === '/api/cleanup/delete') {
            if (req.method === 'POST') return await handleCleanupDelete(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/system/status ----------
          if (req.url === '/api/system/status') {
            if (req.method === 'GET') return await handleSystemStatus(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/focus-session ----------
          if (req.url === '/api/focus-session') {
            if (req.method === 'POST') return await handleFocusSession(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/session/analyze ----------
          if (req.url === '/api/session/analyze') {
            if (req.method === 'POST') return await handleSessionAnalyze(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/session/kill ----------
          if (req.url === '/api/session/kill') {
            if (req.method === 'POST') return await handleSessionKill(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // ---------- /api/device/info ----------
          if (req.url === '/api/device/info') {
            if (req.method === 'GET') return await handleDeviceInfo(req, res);
            return jsonError(res, 'Method not allowed', 405);
          }

          // Unknown API route
          jsonError(res, 'Not found', 404);
        } catch (err) {
          jsonError(res, err.message, 500);
        }
      });
    },
  };
}

// ---------------------------------------------------------------------------
// Vite config
// ---------------------------------------------------------------------------

export default defineConfig({
  plugins: [react(), apiMiddlewarePlugin()],
});
