import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeColumnExtrema, convertCsvToBooktabs, detectDelimiter, formatNumericCell,
  parseCsv, parseNumericCell,
} from '../src/core/index.js';

const tex = String.raw;

test('auto-detects commas, tabs, and semicolons outside quoted fields', () => {
  for (const separator of [',', '\t', ';']) {
    const input = ['Name' + separator + 'Notes', 'A' + separator + '"x,y;z\tw"'].join('\n');
    assert.equal(detectDelimiter(input), separator);
    assert.deepEqual(parseCsv(input), {
      rows: [['Name', 'Notes'], ['A', 'x,y;z\tw']],
      delimiter: separator,
      warnings: [],
    });
  }
  assert.equal(detectDelimiter('Name\n"quoted, name"'), ',');
});

test('honors manual delimiter overrides and rejects unsupported separators', () => {
  const input = 'a,b;c,d\n1,2;3,4';
  assert.deepEqual(parseCsv(input, { delimiter: ';' }).rows, [['a,b', 'c,d'], ['1,2', '3,4']]);
  assert.throws(() => parseCsv(input, { delimiter: '|' }), RangeError);
});

test('parses BOM, mixed line endings, quoted newlines, and escaped quotes', () => {
  assert.deepEqual(parseCsv('\uFEFFName,Notes\r\nA,"said ""hi"",\rnext line"\rB,""\n\n'), {
    rows: [['Name', 'Notes'], ['A', 'said "hi",\nnext line'], ['B', '']],
    delimiter: ',',
    warnings: [],
  });
});

test('pads short and wide rows and reports their physical line numbers', () => {
  const { rows, warnings } = parseCsv('A,B\n"two\nlines",x\nshort\nwide,y,\n', { delimiter: ',' });
  assert.deepEqual(rows, [['A', 'B', ''], ['two\nlines', 'x', ''], ['short', '', ''], ['wide', 'y', '']]);
  assert.deepEqual(warnings.map(({ code, level, line }) => [code, level, line]), [
    ['RAGGED_ROW', 'warning', 4], ['RAGGED_ROW', 'warning', 5],
  ]);
});

test('returns the partial field and a diagnostic for an unclosed quote', () => {
  const { rows, warnings } = parseCsv('A,B\n1,"first\nsecond');
  assert.deepEqual(rows, [['A', 'B'], ['1', 'first\nsecond']]);
  assert.deepEqual(warnings.map(({ code, line }) => [code, line]), [['UNCLOSED_QUOTE', 2]]);
});

test('retains explicitly quoted empty cells and ignores empty records at EOF', () => {
  assert.deepEqual(parseCsv('\uFEFF\r\n\n').rows, []);
  assert.deepEqual(parseCsv('A,B\n"",\n\n').rows, [['A', 'B'], ['', '']]);
});

test('classifies signed decimals, grouped numbers, scientific notation, and percentages', () => {
  for (const [raw, value, suffix] of [
    ['-.42', -0.42, ''], ['1,250.5', 1250.5, ''], ['+4.2e-3', 0.0042, ''], [' 98.2% ', 98.2, '%'],
  ]) {
    assert.deepEqual(parseNumericCell(raw), { kind: 'number', value, sd: null, suffix, raw });
  }
});

test('classifies all three uncertainty separators and keeps percentage units', () => {
  for (const separator of ['±', '+/-', '+-']) {
    const raw = '-1.25 ' + separator + ' 0.08%';
    const cell = parseNumericCell(raw);
    assert.deepEqual(cell, { kind: 'uncertainty', value: -1.25, sd: 0.08, suffix: '%', raw });
    assert.equal(formatNumericCell(cell), '-1.25 ± 0.08%');
  }
});

test('preserves text, malformed numeric cells, and nonfinite values', () => {
  for (const raw of ['', 'N/A', '--', 'ResNet-50', '1,25', '1 ±', '1e999', '2 ± 1e999']) {
    const cell = parseNumericCell(raw);
    assert.deepEqual(cell, { kind: 'text', value: null, sd: null, suffix: '', raw });
    assert.equal(formatNumericCell(cell, 2), raw);
  }
});

test('rounds half away from zero and avoids a negative zero display', () => {
  for (const [raw, decimals, expected] of [
    ['-2.5', 0, '-3'], ['2.25', 1, '2.3'], ['1.005', 2, '1.01'],
    ['-1.0005 ± 0.1235%', 3, '-1.001 ± 0.124%'],
    ['-0.00001', 4, '0.0000'], ['+1,250.50', 'keep', '+1,250.50'],
  ]) {
    assert.equal(formatNumericCell(parseNumericCell(raw), decimals), expected);
  }
});

test('ranks negative means with ties for both best and second-best distinct values', () => {
  const rows = [['-2 ± 99'], [parseNumericCell('-1 ± 2')], ['-1'], ['-3'], ['-2'], ['N/A']];
  assert.deepEqual(computeColumnExtrema(rows, ['Score'], { underlineSecondBest: true }), [{
    direction: 'max', best: -1, worst: -3, secondBest: -2,
    bestRows: [1, 2], worstRows: [3], secondBestRows: [0, 4],
  }]);
});

test('uses lower-is-better hints, upward arrows, and per-column direction overrides', () => {
  const rows = [['1', '1', '1', '1', 'N/A'], ['2', '2', '2', '2', '--']];
  const headers = ['Latency', 'Error ↑', 'Score', 'Score ↓', 'Text'];
  const result = computeColumnExtrema(rows, headers, { columnDirections: { 2: 'min', 3: 'none' } });
  assert.deepEqual(result.map(({ direction, bestRows }) => [direction, bestRows]), [
    ['min', [0]], ['max', [1]], ['min', [0]], ['none', []], ['max', []],
  ]);
  for (const [highlightMode, bestRows] of [['min', [0]], ['max', [1]], ['none', []]]) {
    assert.deepEqual(computeColumnExtrema(rows, headers, { highlightMode })[0].bestRows, bestRows);
  }
});

test('generates IEEE table* markup with caption, sanitized label, and booktabs rules', () => {
  const { output, stats, warnings } = convertCsvToBooktabs('Method,Score\nA,1\nB,2', {
    twoColumn: true, caption: 'A & B', label: ' tab:my result ',
  });
  assert.equal(output, [
    tex`% Required packages: \usepackage{booktabs}`,
    tex`\begin{table*}[t]`, tex`\centering`, tex`\caption{A \& B}`, tex`\label{tab:my-result}`,
    tex`\begin{tabular}{lr}`, tex`\toprule`, tex`Method & Score \\`, tex`\midrule`,
    tex`A & 1 \\`, tex`B & \textbf{2} \\`, tex`\bottomrule`, tex`\end{tabular}`, tex`\end{table*}`,
  ].join('\n'));
  assert.deepEqual(stats, { rows: 2, cols: 2, delimiter: ',', boldedCells: 1 });
  assert.deepEqual(warnings, []);
});

test('generates Nature captions, footnote comments, and column alignment overrides', () => {
  const { output } = convertCsvToBooktabs('Method;Score\nA;1', {
    style: 'nature', caption: 'Results', footnote: 'First\r\nSecond', includePreambleComment: false,
    textAlign: 'c', numericAlign: 'l',
  });
  assert.ok(output.startsWith([
    tex`\begin{table}[htbp]`, tex`\centering`, tex`\caption{\textbf{Results}}`,
    tex`\label{tab:results}`, tex`\begin{tabular}{cl}`,
  ].join('\n')));
  assert.ok(output.endsWith([tex`\end{tabular}`, '% First Second', tex`\end{table}`].join('\n')));
});

test('renders Minimal tables with tied bold and second-place underline in standard mode', () => {
  const { output, stats } = convertCsvToBooktabs('Model_name,Error ↓\nA&1,-3 +/- 0.5%\nB,-3\nC,-1\nD,1', {
    style: 'minimal', underlineSecondBest: true, includePreambleComment: false, decimals: 1,
  });
  assert.ok(output.startsWith(tex`\begin{tabular}{lr}`));
  assert.ok(output.endsWith(tex`\end{tabular}`));
  assert.ok(output.includes(tex`Model\_name & Error $\downarrow$`));
  assert.ok(output.includes(tex`A\&1 & \textbf{-3.0 $\pm$ 0.5\%}`));
  assert.ok(output.includes(tex`B & \textbf{-3.0}`));
  assert.ok(output.includes(tex`C & \underline{-1.0}`));
  assert.equal(stats.boldedCells, 2);
});

test('sizes siunitx columns for signs, rounding carries, uncertainty, and scientific notation', () => {
  const { output } = convertCsvToBooktabs('Model,Score,Rate\nA,9.999 ± 0.12%,1e-12\nB,-1.25 ± 0.02%,2e-10\nC,N/A,--', {
    style: 'nature', useSiunitx: true, underlineSecondBest: true,
  });
  assert.ok(output.includes(tex`\sisetup{detect-weight=true, mode=text, separate-uncertainty=true}`));
  assert.ok(output.includes(tex`\begin{tabular}{lS[table-format=-1.3(2)]S[table-format=1.0e-2]}`));
  assert.ok(output.includes('{Model} & {Score} & {Rate}'));
  assert.ok(output.includes(tex`{A} & \bfseries 9.999 \pm 0.12{\%} & {\underline{1e-12}}`));
  assert.ok(output.includes(tex`{B} & {\underline{-1.25 $\pm$ 0.02\%}} & \bfseries 2e-10`));
  assert.ok(output.includes('{C} & {N/A} & {--}'));

  const rounded = convertCsvToBooktabs('Score\n9.999', { decimals: 2, useSiunitx: true });
  assert.ok(rounded.output.includes('S[table-format=2.2]'));
  assert.ok(rounded.output.includes(tex`\bfseries 10.00`));
});

test('preserves user-authored LaTeX when escaping is disabled and forwards warnings', () => {
  const { output, stats, warnings } = convertCsvToBooktabs(tex`\emph{Model},Score
\emph{A}`, { escapeLatex: false, highlightMode: 'none' });
  assert.ok(output.includes(tex`\emph{Model} & Score`));
  assert.ok(output.includes(tex`\emph{A} & `));
  assert.deepEqual(stats, { rows: 1, cols: 2, delimiter: ',', boldedCells: 0 });
  assert.deepEqual(warnings.map(({ code, line }) => [code, line]), [['RAGGED_ROW', 2]]);
});

test('handles empty and header-only input', () => {
  assert.deepEqual(convertCsvToBooktabs(''), {
    output: '', stats: { rows: 0, cols: 0, delimiter: ',', boldedCells: 0 }, warnings: [],
  });
  const { output, stats } = convertCsvToBooktabs('Model,Score');
  assert.ok(output.includes(tex`\begin{tabular}{ll}`));
  assert.deepEqual(stats, { rows: 0, cols: 2, delimiter: ',', boldedCells: 0 });
});
