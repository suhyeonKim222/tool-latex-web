# QuickTeX Web · 2분 수동 테스트 가이드

- **프로젝트 유형**은 빌드 없이 실행되는 정적 웹 앱입니다(`static_web`, 웹 루트 `.`). CSV/TSV 변환과 BibTeX 정리는 브라우저에서 처리합니다.
- **대시보드 미리보기**는 1-Click Preview에서 [`/preview/tool-latex-web/`](/preview/tool-latex-web/)를 엽니다.
- **로컬 실행**은 저장소 루트에서 `python3 -m http.server 8000 --bind 127.0.0.1`을 실행한 뒤 <http://127.0.0.1:8000/>를 엽니다.
- **자동 테스트(2026-12-13)**에서 `node --test tests/*.test.mjs`는 50/50 통과했습니다. `python3 scripts/verify_snapshots.py`는 비밀정보 검사, 로컬 리소스 검사(12개 파일), 스냅샷 3개를 통과했습니다. 이번 실행의 HTTP 검사는 샌드박스에서 루프백 포트 바인딩이 차단되어 미검증입니다(종료 코드 1). [이전 릴리스 검증 기록](REVIEW.md)에는 HTTP 경로 13개가 모두 200으로 기록되어 있습니다.

## 수동 체크리스트

새로고침해 기본 옵션에서 시작합니다. 3번 파일 테스트에는 저장소의 [`edge-cases.tsv`](tests/fixtures/edge-cases.tsv)를 사용합니다.

- [ ] **CSV 샘플.** `CSV/TSV Table`에서 `Load Sample`을 누릅니다. `4 data rows, 6 columns`가 표시됩니다. 출력에 `\begin{table}[t]`, `\toprule`, `\bottomrule`, `\textbf{94.23 $\pm$ 0.41}`이 있습니다.
- [ ] **표 옵션과 내보내기.** 같은 입력으로 `Table style`을 `Nature`로 바꾸고 `Align decimals with siunitx`를 체크합니다. 출력에 `\begin{table}[htbp]`와 `S[table-format=-2.2(2)]`가 즉시 나타납니다. `Copy LaTeX`를 눌러 텍스트 편집기에 붙여넣고 `Download .tex`로 받은 `table.tex`를 엽니다. 두 내용이 현재 출력과 일치합니다.
- [ ] **TSV 파일과 경계 사례.** `Table style`을 `IEEE`로 되돌리고 `Align decimals with siunitx`를 해제합니다. `Choose a CSV/TSV file` 영역에 `edge-cases.tsv`를 끌어 놓습니다. `5 data rows, 5 columns`가 표시되고 `Smith, Jones, and Lee`가 한 셀에 유지됩니다. `Alpha`와 `Beta` 행 모두에 `\textbf{0.95}`와 `\textbf{-1.20}`이 있고 `Warning, line 6: Expected 5 columns from the header, found 2.`가 표시됩니다.
- [ ] **BibTeX 중복 제거와 저장.** `BibTeX Cleaner`에서 `Load Sample`을 누릅니다. `5 input entries, 4 output entries`와 `Removed duplicate smith_duplicate_doi. Kept smith2021nested.`가 표시됩니다. `Download .bib`로 받은 `references.bib`에 `@article{Smith2021Nested,`가 있습니다.
- [ ] **BibTeX 필수 필드 경고.** `BibTeX input`의 전체 내용을 `@article{old, author={Doe, Jane}, title={DNA & AI}, year={2024}}`로 교체합니다. 출력에 `@article{Doe2024Dna,`와 `{DNA \& AI}`가 있고 `Warning, line 1: Doe2024Dna (@article): add missing required field journal.`이 표시됩니다.
- [ ] **빈 입력.** 이어서 `Clear`를 누릅니다. 입력·출력·진단 목록이 비워지고 `Input and output cleared.`가 표시됩니다. `Copy BibTeX`와 `Download .bib`가 비활성화됩니다.
- [ ] **모바일과 키보드.** 뷰포트 너비를 390px로 설정합니다. 입력과 출력이 세로로 배치되고 페이지 가로 스크롤이 생기지 않습니다. `CSV/TSV Table` 탭에 포커스를 둔 채 → 키를 누르면 `BibTeX Cleaner` 탭으로 선택과 포커스가 함께 이동합니다. `100% Client-Side • Zero Uploads` 배지가 보이고 `Explore kit-latex-python` 링크의 주소는 `https://suhyeonkim222.github.io/kit-latex-python/`입니다.

**PASS**는 7개 항목의 기대 결과가 모두 일치할 때입니다. **FAIL**은 결과가 하나라도 다를 때입니다. 재현한 항목 번호, 입력, 실제 출력이나 오류 메시지를 기록합니다. 실행하지 못한 항목은 미검증으로 남깁니다.
