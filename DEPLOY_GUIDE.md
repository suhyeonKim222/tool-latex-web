# QuickTeX Web · 무료 배포 가이드

저장소 루트의 `index.html`, `assets/`, `src/`를 그대로 제공하는 정적 사이트입니다. 패키지 설치와 빌드 없이 기본 호스팅 주소로 배포할 수 있습니다.

## 배포 전 점검표

- [ ] **비밀정보** — `.env`, API 키, 토큰, 개인 자격 증명, 실제 연구 데이터가 공개할 파일이나 Git 이력에 없는지 확인합니다. 아래 Python 검사와 함께 배포 대상 변경 내역을 검토합니다.
- [ ] **개인 절대 경로** — `git grep -Il -E '[/]Users/' HEAD`의 출력이 없어야 합니다. `git log --oneline -G '[/]Users/' main..auto/agent-work`로 공개 대상 브랜치 이력도 검사합니다. 현재 `CHECKPOINTS.md`에 해당 경로가 있고 브랜치 이력에서도 발견됐으므로, 공개할 파일과 이력 양쪽을 정리하고 재검사한 뒤 푸시합니다.
- [ ] **클린 작업 트리** — 두 가이드를 포함해 배포할 변경을 커밋한 뒤 `git status --porcelain` 출력이 없고 `git diff --check`가 성공해야 합니다.
- [ ] **자동 검증** — `node --test tests/*.test.mjs`와 `python3 scripts/verify_snapshots.py`가 모두 종료 코드 0이어야 합니다. Python 검사는 루프백 포트를 열 수 있는 환경에서 실행하며 HTTP 경로 13개가 모두 200인지 확인합니다.
- [ ] **공개 파일** — 루트에 `index.html`과 `.nojekyll`이 있고 CSS와 JS가 상대 경로로 연결되는지 확인합니다. 루트 배포에 포함되는 문서와 테스트 자료도 공개 가능한지 검토합니다.

## 병합 및 푸시

1. `git remote -v`로 `origin`이 게시할 GitHub 저장소인지 확인합니다. 현재 로컬 저장소에는 원격이 등록되어 있지 않습니다. 처음 연결할 때는 GitHub에서 빈 저장소를 만든 뒤 `git remote add origin https://github.com/OWNER/tool-latex-web.git`을 실행합니다(`OWNER`를 계정명으로 교체). 기존 원격에 `main`이 있으면 `git fetch origin` 후 아래 병합 전에 로컬 `main`에서 `git merge --ff-only origin/main`을 실행합니다. 충돌하거나 브랜치가 갈라져 있으면 푸시를 중단합니다.
2. 점검을 마친 `auto/agent-work`를 병합합니다. 병합된 `main`에서 점검표의 파일 및 자동 검사를 다시 통과한 뒤 푸시합니다.

   ```sh
   git switch main
   git merge --ff-only auto/agent-work
   ```

   ```sh
   git push -u origin main
   ```

## 무료 호스팅 설정

- **GitHub Pages** — GitHub Free에서는 공개 저장소를 사용합니다. **Settings → Pages → Build and deployment**에서 **Deploy from a branch → main → /(root) → Save**를 선택합니다. 배포가 성공하면 Pages가 표시하는 `https://OWNER.github.io/tool-latex-web/`을 엽니다. [GitHub Pages 설정 문서](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- **Cloudflare Pages** — Free 플랜에서 **Workers & Pages → Create application → Pages → Import an existing Git repository**를 열고 저장소를 선택합니다. **Framework preset**은 `None`, **Production branch**는 `main`, **Build command**는 실제 빌드를 하지 않는 `exit 0`, **Build output directory**와 **Root directory**는 저장소 루트(`.`)로 설정합니다. 배포 후 발급된 `*.pages.dev` 주소를 엽니다. [Cloudflare Pages 정적 HTML 배포](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/) · [Free 플랜 한도](https://developers.cloudflare.com/pages/platform/limits/)

공개 URL에서 개발자 도구의 Network 탭을 열고 새로고침합니다. 페이지·CSS·JS가 HTTP 200으로 로드되는지 확인한 뒤 [2분 수동 테스트](TEST_GUIDE.md)를 실행합니다. 외부 툴킷 링크를 열기 전까지 샘플을 변환해도 외부 요청이 발생하지 않아야 합니다.
