import assert from 'node:assert/strict';
import test from 'node:test';
import { escapeLatex, protectBibtexValue } from '../src/core/latex-escape.js';

test('escapes all LaTeX text specials without reprocessing generated commands', () => {
  assert.equal(
    escapeLatex(String.raw`\{}&%$#_~^`),
    String.raw`\textbackslash{}\{\}\&\%\$\#\_\textasciitilde{}\textasciicircum{}`,
  );
});

test('preserves empty strings, whitespace, and Unicode text', () => {
  for (const value of ['', '  Résumé ± 東京\n\t']) {
    assert.equal(escapeLatex(value), value);
    assert.equal(protectBibtexValue(value), value);
  }
});

test('treats LaTeX syntax from plain text inputs literally', () => {
  assert.equal(escapeLatex(String.raw`\pm & \%`), String.raw`\textbackslash{}pm \& \textbackslash{}\%`);
});

test('protects only the four BibTeX prose specials inside nested braces', () => {
  const value = String.raw`{\"O}rsted and {{DNA} & RNA} at 100%: #1_A ($x^2$ ~ $y$)`;
  const expected = String.raw`{\"O}rsted and {{DNA} \& RNA} at 100\%: \#1\_A ($x^2$ ~ $y$)`;
  assert.equal(protectBibtexValue(value), expected);
  assert.equal(protectBibtexValue(expected), expected);
});

test('preserves existing escapes and accounts for backslash parity', () => {
  const value = String.raw`\& \% \# \_ \\& \\\% \\\\_`;
  const expected = String.raw`\& \% \# \_ \\\& \\\% \\\\\_`;
  assert.equal(protectBibtexValue(value), expected);
  assert.equal(protectBibtexValue(expected), expected);
});

test('preserves standalone URLs and DOI values verbatim', () => {
  const values = [
    '  https://example.org/a_b?q=50%25&n=2#data  ',
    'HTTP://dx.doi.org/10.1234/a_b#part',
    '10.1234/a_b(2)&c#d%25',
    'DOI: 10.12345/a_b%25#c',
  ];

  for (const value of values) {
    assert.equal(protectBibtexValue(value), value);
  }
});

test('protects prose around embedded URLs and DOIs', () => {
  const value = 'A&B <https://example.org/a_b?q=1&v=%25#ref> & {doi:10.1234/c_d#v} #2';
  const expected = String.raw`A\&B <https://example.org/a_b?q=1&v=%25#ref> \& {doi:10.1234/c_d#v} \#2`;
  assert.equal(protectBibtexValue(value), expected);
  assert.equal(protectBibtexValue(expected), expected);
});
