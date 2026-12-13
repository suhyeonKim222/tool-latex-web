# BRIEF.md — QuickTeX Web: Browser CSV & BibTeX to Publication-Grade LaTeX Converter

## 1. Project Name & One-Line Summary / 프로젝트명 및 한 줄 요약
- **Project Slug (`name`)**: `tool-latex-web`
- **Track (`kit` | `mvp` | `scan` | `tool`)**: `tool`
- **One-Line Pitch / 한 줄 요약**:
  - Python 설치 없이 브라우저에 CSV나 지저분한 BibTeX을 붙여넣으면 즉시 IEEE/Nature 규격 LaTeX `booktabs` 표와 정제된 `.bib`로 변환해 주는 무료 웹 도구 (`kit-latex-python` 유입 퍼널)
  - Zero-install, 100% client-side web utility that turns CSV/TSV into publication-ready LaTeX `booktabs` tables and cleans messy BibTeX entries instantly, funneling organic STEM traffic to `kit-latex-python`.

## 2. Problem & Target Users / 해결하려는 문제 및 타겟 사용자
- **Target Users / 주요 사용자**:
  - Overleaf를 사용하는 이공계 대학원생, 연구원, 논문 마감 직전에 표와 참고문헌을 빠르게 정리해야 하는 데이터 사이언티스트.
- **Core Problem / 핵심 문제**:
  - 기존 온라인 LaTeX 표 생성기는 수동 타이핑 중심이거나, `_`, `%`, `&` 같은 특수문자 이스케이프·열별 최고 성능 자동 볼드(`\textbf{}`)·`mean ± sd` 포맷팅을 제대로 지원하지 않음.
  - Google Scholar 등에서 복사한 BibTeX은 중복 항목, 깨진 특수문자, 들쭉날쭉한 인용 키 때문에 Overleaf 컴파일 경고를 유발함.

## 3. Core Features & MVP Scope / 핵심 기능 및 MVP 범위
1. **Feature 1 (핵심 로직 / Core Logic)**:
   - **CSV/TSV → LaTeX `booktabs` 엔진:** 붙여넣기 또는 파일 드래그앤드롭 지원, 자동 구분자 감지(쉼표/탭), LaTeX 특수문자 자동 이스케이프, 소수점 자릿수 일괄 반올림, 열별 최고값/최저값 자동 `\textbf{}` 강조, `siunitx` 정렬 옵션, IEEE/Nature 캡션·라벨 스니펫 생성.
   - **BibTeX Cleaner & Formatter 엔진:** `.bib` 파싱, 중복 항목 탐지·제거(DOI/제목 기준), 인용 키 표준화(`AuthorYearFirstword`), 특수문자(`&`, `%`) 자동 보호, 연도/저자순 정렬, 누락 필수 필드 경고 리포트.
2. **Feature 2 (인터페이스 / CLI or UI)**:
   - 좌측 입력 / 우측 실시간 LaTeX 출력 2분할 UI (원클릭 복사, `.tex`/`.bib` 다운로드, 샘플 데이터 불러오기 버튼).
   - 하단/사이드에 비침투형 안내 배너로 `https://suhyeonkim222.github.io/kit-latex-python/` (Python 벡터 그래프 CLI + Overleaf 논문 템플릿 스타터 키트) 자연스럽게 연결.
3. **Feature 3 (데이터 / 내보내기 / 패키징)**:
   - 100% 정적 웹(GitHub Pages 즉시 배포), SEO 최적화 메타태그·예제 가이드 섹션("How to convert Pandas CSV to IEEE booktabs table").
- **Out of Scope (이번 MVP에서 제외할 항목)**:
  - 백엔드 서버, 서버 측 LaTeX/PDF 컴파일, 회원가입/로그인, 유료 결제 직접 처리.

## 4. Tech Stack & Constraints / 기술 스택 및 제약 조건
- **Language & Runtime / 언어 및 런타임**: Zero-build Vanilla HTML5, CSS3, ES Modules JavaScript (외부 CDN 불필요), 단위 테스트 `node --test` (및 Python 회귀 검증 스크립트).
- **Zero-Cost & Privacy Constraints / 무과금·보안 제약**:
  - $0 호스팅(GitHub Pages), 100% 브라우저 로컬 처리(미출판 논문 데이터가 외부 서버로 전송되지 않음을 명시 — 연구원 신뢰 핵심 포인트).
- **Target Human Language for Product UI / 제품 UI 언어**:
  - 코드/커밋/UI/문서 모두 글로벌 타겟 English, 개발 리포트는 Korean.

## 5. Desired Development Phases / 희망 개발 단계 (비차단 체크포인트 단위)
- **Phase 1 — Pure CSV-to-Booktabs & BibTeX Cleaner Engines + Unit Tests (변환 엔진 및 단위 테스트)**:
  - 엣지 케이스(따옴표 내부 쉼표, `mean ± sd`, 음수, 특수문자, 중첩 중괄호 BibTeX)를 모두 통과하는 순수 JS 엔진 및 25개 이상 단위 테스트.
- **Phase 2 — Split-Pane Interactive Web App & Funnel Integration (웹 UI 및 퍼널 연결)**:
  - 탭 전환(CSV Table / BibTeX Cleaner), 실시간 옵션 토글, 원클릭 복사·다운로드, `kit-latex-python` 랜딩 링크 연결.
- **Phase 3 — SEO Content, Accessibility, Smoke Tests & GitHub Pages Docs (SEO, 마감 품질 및 배포)**:
  - 검색 유입용 예제·FAQ·JSON-LD, 모바일 대응, `README.md` 및 GitHub Pages 배포 설정.

## 6. Verification & Done Criteria / 검증 및 완료 기준
- **Automated Verification Commands / 자동 검증 명령어**:
  - `node --test tests/*.test.mjs` 전원 통과, 샘플 CSV/BibTeX 스냅샷 회귀 테스트 통과.
- **2-Minute Human Smoke Check / 2분 수동 확인 포인트**:
  - 브라우저에서 샘플 머신러닝 벤치마크 CSV와 중복 BibTeX을 붙여넣고 `\toprule ... \bottomrule` 및 `\textbf{}` 출력과 `kit-latex-python` 링크 동작을 2분 내 확인.
