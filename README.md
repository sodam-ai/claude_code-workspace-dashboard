# claude_code-workspace-dashboard (CCWD)

> Claude Code 워크스페이스를 한눈에 관리하는 로컬 대시보드

[![License: MIT](https://img.shields.io/badge/License-MIT-violet.svg)](./LICENSE)
[![React](https://img.shields.io/badge/React-19-61dafb?logo=react)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite)](https://vitejs.dev)

---

## 목차

- [프로젝트 소개](#프로젝트-소개)
- [주요 기능](#주요-기능)
- [설치 및 실행 방법](#설치-및-실행-방법)
- [완전 초보자 가이드](#완전-초보자-가이드)
- [폴더 구조](#폴더-구조)
- [환경 변수 설정](#환경-변수-설정)
- [배포 방법](#배포-방법)
- [운영 시 주의사항](#운영-시-주의사항)

---

## 프로젝트 소개

CCWD는 **Claude Code CLI**를 사용하는 개인 또는 팀을 위한 로컬 웹 대시보드입니다.

설치된 훅(Hook), 플러그인, 스킬, 에이전트, 설정 파일을 시각적으로 확인하고 관리할 수 있으며,
개발 환경의 현재 상태를 실시간으로 모니터링합니다.

**별도 서버나 클라우드 없이 내 컴퓨터에서만 실행됩니다. 외부로 데이터가 전송되지 않습니다.**

---

## 주요 기능

| 탭 | 기능 |
|----|------|
| 🖥 모니터 | Claude CLI 버전 감지, 활성 세션 목록, 원격 기기 관리 |
| 🪝 훅 | hooks.json 이벤트별 훅 목록, 명령어·설명 표시, 추가·삭제 |
| 🔌 플러그인 | 설치된 플러그인 목록, 버전·범위 표시 |
| ⚙️ 설정 | settings.json 시각적 요약 + JSON 직접 편집·저장 |
| 🗺 능력맵 | 에이전트·스킬·커넥터·훅·플러그인 전체 목록 및 작동 원리 |
| 📖 가이드 | CLAUDE.md 템플릿 10종 생성 (기본·보안·TDD·React·API·바이브코딩 등) |
| 🏆 하네스 | Claude Code 설정 품질 점수 (7개 항목, 100점 만점) |

---

## 설치 및 실행 방법

### 사전 조건

- [Node.js 18 이상](https://nodejs.org) 설치 필요
- [Claude Code CLI](https://claude.ai/code) 설치 필요 (설정 파일 읽기용)

### 빠른 시작

```bash
# 1. 저장소 복제
git clone https://github.com/[계정명]/claude_code-workspace-dashboard.git
cd claude_code-workspace-dashboard

# 2. 의존성 설치
npm install

# 3. 개발 서버 실행
npm run dev
```

브라우저에서 `http://localhost:5173` 접속
(포트가 사용 중이면 5174, 5175 순으로 자동 변경)

### 빌드 (정적 파일 생성)

```bash
npm run build
# dist/ 폴더에 정적 파일 생성됨
```

---

## 완전 초보자 가이드

> 코딩을 한 번도 해본 적 없어도 괜찮습니다. 아래 순서대로만 따라하면 됩니다.

### 1단계 — Node.js 설치

1. [nodejs.org](https://nodejs.org) 접속
2. **LTS** 버전 다운로드 클릭
3. 설치 파일 실행 → 계속 "다음" 클릭
4. 완료

### 2단계 — 프로그램 다운로드

1. 이 페이지 상단 초록색 **Code** 버튼 클릭
2. **Download ZIP** 클릭
3. 다운로드된 ZIP 파일 압축 해제 (예: 바탕화면)

### 3단계 — 터미널(명령 프롬프트) 열기

- **Windows**: 시작 메뉴 → "cmd" 검색 → 명령 프롬프트 실행
- **Mac**: Spotlight(⌘+스페이스) → "터미널" 검색 → 실행

### 4단계 — 프로그램 폴더로 이동

```
cd [압축 해제한 폴더 경로]
```

예시 (Windows 바탕화면에 압축 해제한 경우):
```
cd C:\Users\내이름\Desktop\claude_code-workspace-dashboard
```

### 5단계 — 실행

```
npm install
npm run dev
```

`npm install`은 처음 한 번만 실행하면 됩니다.

### 6단계 — 브라우저에서 열기

터미널에 `http://localhost:5173` 주소가 보이면 브라우저 주소창에 입력합니다.

> **프로그램 종료할 때**: 터미널에서 `Ctrl + C` 누르기

---

## 폴더 구조

```
claude_code-workspace-dashboard/
├── src/
│   ├── App.jsx          # 전체 대시보드 UI (7개 탭 + 모든 컴포넌트)
│   └── main.jsx         # React 진입점
├── index.html           # HTML 진입점 + 전역 스타일
├── vite.config.js       # Vite 설정 + 로컬 파일 시스템 API 미들웨어
├── package.json         # 프로젝트 정보 및 의존성 목록
├── .gitignore           # Git 제외 파일 목록
├── LICENSE              # MIT 라이선스 (SoDam AI Studio)
├── README.md            # 한국어 문서 (현재 파일)
├── README.en.md         # 영어 문서
└── .PRD/                # 기획 문서 (PRD, 데이터 모델, 페이즈 계획)
```

---

## 환경 변수 설정

**이 프로젝트는 환경 변수가 필요하지 않습니다.**

`~/.claude/settings.json` 등 Claude Code 설정 파일을 로컬에서 직접 읽습니다.
별도의 API 키나 외부 서비스 연동 없이 동작합니다.

---

## 배포 방법

### ⭐ 강력 추천: Vercel 배포

> GitHub 연동만으로 5분 안에 배포 가능. 코딩 지식 불필요.

1. [vercel.com](https://vercel.com) 회원가입 (GitHub 계정으로 로그인)
2. **Add New Project** 클릭
3. GitHub 저장소 `claude_code-workspace-dashboard` 선택
4. Framework Preset: **Vite** (자동 감지됨)
5. **Deploy** 클릭

배포 완료 후 `https://[프로젝트명].vercel.app` 주소로 접근 가능합니다.

**Vercel의 장점:**
- 무료 플랜으로 충분
- GitHub에 코드 푸시하면 자동 재배포
- HTTPS 자동 적용
- 전 세계 CDN으로 빠른 속도

> ⚠️ **중요한 주의사항**: 배포된 웹 버전은 로컬 Claude Code 설정 파일(`~/.claude/`)을 읽을 수 없습니다.
> **실제 사용(설정 확인·관리)은 반드시 로컬에서 `npm run dev`로 실행하세요.**
> Vercel 배포는 UI 미리보기 또는 팀 공유 목적으로만 활용하세요.

### 로컬 실행 (실제 사용 방법 — 권장)

```bash
npm run dev
# http://localhost:5173
```

### 빌드 후 로컬 서빙

```bash
npm run build
npx serve dist
```

---

## 운영 시 주의사항

1. **로컬 전용 앱**: `~/.claude/` 폴더 파일을 직접 읽고 씁니다. 공용 서버에 올리면 설정 파일을 읽을 수 없어 대부분 기능이 동작하지 않습니다.

2. **설정 저장 시 자동 백업**: 설정 탭에서 저장 시 기존 파일을 자동 백업하지만, 중요한 설정은 별도로도 백업해두세요.

3. **세션 종료 버튼**: 모니터 탭의 "종료" 버튼은 실제 Node.js 프로세스를 강제 종료합니다. 작업 중인 Claude Code 세션에 영향을 줄 수 있으니 신중하게 사용하세요.

4. **Windows 세션 경로**: Windows에서 활성 세션의 작업 경로가 "(알 수 없음)"으로 표시될 수 있습니다. 이는 Windows 프로세스 감지 방식의 제한이며 오류가 아닙니다.

5. **브라우저 새로고침**: 데이터를 최신으로 갱신하려면 각 탭의 새로고침 버튼을 사용하거나 브라우저를 새로고침하세요.

---

## 기술 스택

- **React 19** — UI 컴포넌트
- **Vite 6** — 개발 서버 + 빌드 도구
- **Node.js** — 로컬 파일 시스템 API (Vite 커스텀 미들웨어)
- **Pretendard** — 한국어 최적화 웹폰트

---

## 라이선스

[MIT License](./LICENSE) © 2026 SoDam AI Studio

---

*English documentation: [README.en.md](./README.en.md)*
