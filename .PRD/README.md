# Claude 워크스페이스 대시보드 v2 — PRD 네비게이션

## 문서 목록

| 파일 | 내용 |
|------|------|
| [01_PRD.md](./01_PRD.md) | 제품 요구사항 — 목적, 기능, 비기능 요건 |
| [02_DATA_MODEL.md](./02_DATA_MODEL.md) | 데이터 모델 — API 엔드포인트, 응답 스키마 |
| [03_PHASES.md](./03_PHASES.md) | Phase 분리 계획 — 구현 순서, 완료 기준 |
| [04_PROJECT_SPEC.md](./04_PROJECT_SPEC.md) | 프로젝트 스펙 — 기술 스택, 파일 구조, AI 행동 규칙 |

## 한 줄 요약

Template 1(React 19+Vite6, 12탭) 소스를 기반으로 Template 2의 독점 기능(브리핑·하네스·71에이전트·102스킬·CSS폴리시)을 통합한 npm 기반 Claude 워크스페이스 대시보드.

## 확정 결정 사항

| 항목 | 결정 |
|------|------|
| 베이스 | Template 1 (소스 코드 보유, 편집 가능) |
| 런타임 | `npm run dev` → localhost:5173 |
| 추가 탭 | 브리핑(🎯), 하네스(🏗️) → 총 14탭 |
| 매핑 확장 | 에이전트 22→71개, 스킬 17→102개 |
| CSS 폴리시 | Template 2 index.html `<style>` 블록 이식 |
| 신규 API | 브리핑 6개 엔드포인트를 vite.config.js에 추가 |
