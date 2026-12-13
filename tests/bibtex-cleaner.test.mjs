import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanBibtex, parseBibtex } from '../src/core/index.js';

const bib = String.raw;

test('parses both entry delimiters and preserves nested braces and multiline quoted values', () => {
  const { entries, passthrough, warnings } = parseBibtex(bib`@Article(first,
  TITLE = "{DNA} and {"quoted"} with {\"o}
across lines",
  year = 2024
)
@misc{second, title = {More {{Nested} Braces}},}`);
  assert.deepEqual(entries.map(({ type, key, line, fields }) => [type, key, line, { ...fields }]), [
    ['article', 'first', 1, { title: bib`{DNA} and {"quoted"} with {\"o}
across lines`, year: '2024' }],
    ['misc', 'second', 6, { title: 'More {{Nested} Braces}' }],
  ]);
  assert.deepEqual(passthrough, []);
  assert.deepEqual(warnings, []);
});

test('retains bare tokens and the raw expression for concatenated values', () => {
  const source = '@misc{item, month = jan, year = 2025, title = prefix # { and } # "suffix"}';
  const { entries, warnings } = parseBibtex(source);
  assert.equal(entries.length, 1);
  assert.deepEqual({ ...entries[0].fields }, { month: 'jan', year: '2025', title: 'prefix and suffix' });
  assert.equal(entries[0].rawFields.title, 'prefix # { and } # "suffix"');
  assert.deepEqual(warnings, []);
});

test('retains special blocks and skips percent comments between tokens', () => {
  const blocks = ['@string{pub = "Example"}', '@preamble("prefix" # pub)', '@comment{ignore @misc{x,} here}'];
  const source = [...blocks, '% @misc{ignored,}', '@misc{kept, % field comment', 'publisher = pub}'].join('\r\n');
  const { entries, passthrough, warnings } = parseBibtex(source);
  assert.deepEqual(passthrough.map(({ type, raw, line }) => [type, raw, line]), [
    ['string', blocks[0], 1], ['preamble', blocks[1], 2], ['comment', blocks[2], 3],
  ]);
  assert.deepEqual(entries.map(({ key, line, fields }) => [key, line, fields.publisher]), [['kept', 5, 'pub']]);
  assert.deepEqual(warnings, []);
});

test('reports malformed entries and recovers at the next entry', () => {
  const source = [
    '@article{unclosed, title = {Missing closing brace',
    '@misc{duplicate, title = {First}, TITLE = {Second}}',
    '@misc{missingEquals, title {Text}}',
    '@misc{valid, title = {Kept}}',
  ].join('\n');
  const { entries, warnings } = parseBibtex(source);
  assert.deepEqual(entries.map(({ key, line }) => [key, line]), [['valid', 4]]);
  assert.deepEqual(warnings.map(({ code, level, line }) => [code, level, line]), [
    ['MALFORMED_ENTRY', 'error', 1], ['MALFORMED_ENTRY', 'error', 2], ['MALFORMED_ENTRY', 'error', 3],
  ]);
});

test('deduplicates normalized DOI variants and retains the richest record', () => {
  const source = `@misc{short, title = {Short record}, doi = { doi:10.5555/AbC }}
@misc{rich, title = {Extended record}, doi = {HTTP://DX.DOI.ORG/10.5555/abc}, year = 2024}
@misc{third, title = {Another title}, doi = {https://doi.org/10.5555/ABC}}`;
  const { output, stats, warnings, keyMap } = cleanBibtex(source, { keyStyle: 'keep' });
  assert.deepEqual(stats, {
    inputEntries: 3, outputEntries: 1, duplicatesRemoved: 2, keysRenamed: 0, missingFieldWarnings: 0,
  });
  assert.deepEqual(keyMap, [{ from: 'rich', to: 'rich' }]);
  assert.equal(parseBibtex(output).entries[0].fields.doi, 'HTTP://DX.DOI.ORG/10.5555/abc');
  assert.deepEqual(warnings.map(({ code, level, key, line }) => [code, level, key, line]), [
    ['DUPLICATE_REMOVED', 'info', 'short', 1], ['DUPLICATE_REMOVED', 'info', 'third', 3],
  ]);
  assert.ok(warnings.every(({ message }) => message.includes('Kept rich.')));
});

test('matches normalized titles when DOIs disagree and keeps the first on a richness tie', () => {
  const source = `@misc{first, title = {{DNA}   results!}, doi = {10.5555/one}, note = {{ }}}
@misc{second, title = {dna results}, doi = {10.5555/two}}
@misc{unidentifiedA, title = { }}
@misc{unidentifiedB, title = {}}`;
  const { keyMap, stats } = cleanBibtex(source, { keyStyle: 'keep' });
  assert.deepEqual(keyMap.map(({ from }) => from), ['first', 'unidentifiedA', 'unidentifiedB']);
  assert.equal(stats.duplicatesRemoved, 1);
});

test('resolves duplicates linked by both DOI and title and can disable deduplication', () => {
  const source = `@misc{first, title = {Start}, doi = {10.5555/one}}
@misc{bridge, title = {Finish}, doi = {10.5555/one}}
@misc{rich, title = {Finish}, author = {A Person}, year = 2023}`;
  assert.deepEqual(cleanBibtex(source).keyMap, [{ from: 'rich', to: 'Person2023Finish' }]);
  const retained = cleanBibtex(source, { deduplicate: false });
  assert.deepEqual(retained.keyMap.map(({ from }) => from), ['first', 'bridge', 'rich']);
  assert.equal(retained.stats.duplicatesRemoved, 0);
});

test('builds citation keys from surnames, institutional names, years, and non-stopwords', () => {
  const source = bib`@misc{a, author = {M{\"u}ller, Ada and Jane Smith}, year = {issued 2023}, title = {On the Use of Models}}
@misc{b, author = {María García and John Smith}, year = 2024, title = {Using Networks}}
@misc{c, author = {{Research and Development, Inc.} and John Smith}, title = {The Plan}}
@misc{d, editor = {Jane Doe}, title = {A}}
@misc{e, year = 99, title = {An Article}}`;
  const { keyMap, warnings, stats } = cleanBibtex(source);
  assert.deepEqual(keyMap, [
    { from: 'a', to: 'Muller2023Use' }, { from: 'b', to: 'Garcia2024Networks' },
    { from: 'c', to: 'ResearchAndDevelopmentIncndPlan' }, { from: 'd', to: 'DoendUntitled' },
    { from: 'e', to: 'AnonndArticle' },
  ]);
  assert.equal(stats.keysRenamed, 5);
  assert.deepEqual(warnings.map(({ code, key }) => [code, key]), keyMap.map(({ to }) => ['KEY_RENAMED', to]));
});

test('assigns deterministic collision suffixes before sorting and supports lowercase and original keys', () => {
  const source = Array.from({ length: 28 }, (_, index) =>
    '@misc{original' + index + ', author = {A Smith}, year = 2024, title = {Model ' + index + '}}'
  ).join('\n');
  const pascal = cleanBibtex(source, { sortBy: 'key-asc' });
  assert.equal(new Set(pascal.keyMap.map(({ to }) => to)).size, 28);
  assert.deepEqual(pascal.keyMap.slice(0, 3).map(({ to }) => to), [
    'Smith2024Model', 'Smith2024Modela', 'Smith2024Modelb',
  ]);
  assert.deepEqual(pascal.keyMap.slice(-2).map(({ to }) => to), ['Smith2024Modelz', 'Smith2024Modelaa']);
  assert.deepEqual(pascal.keyMap, cleanBibtex(source, { sortBy: 'original' }).keyMap);
  assert.deepEqual(cleanBibtex(source, { keyStyle: 'lowercase' }).keyMap,
    pascal.keyMap.map(({ from, to }) => ({ from, to: to.toLowerCase() })));
  const kept = cleanBibtex(source, { keyStyle: 'keep' });
  assert.deepEqual(kept.keyMap, pascal.keyMap.map(({ from }) => ({ from, to: from })));
  assert.equal(kept.stats.keysRenamed, 0);
});

test('protects prose literals without changing concatenation operators or identifiers', () => {
  const source = bib`@misc{article,
  title = {A & B} # macro # "50% #1_A \&",
  journal = {Publications & Reviews},
  url = {https://example.org/a_b?x=1&y=%25#fragment},
  doi = {10.5555/a_b#c},
  eprint = {a_b}, issn = {i_s}, isbn = {i_b}, file = {path_a}
}`;
  const options = { keyStyle: 'keep' };
  const { output } = cleanBibtex(source, options);
  const [entry] = parseBibtex(output).entries;
  const [original] = parseBibtex(source).entries;
  assert.equal(entry.rawFields.title, bib`{A \& B} # macro # "50\% \#1\_A \&"`);
  assert.equal(entry.fields.journal, bib`Publications \& Reviews`);
  for (const field of ['url', 'doi', 'eprint', 'issn', 'isbn', 'file']) {
    assert.equal(entry.rawFields[field], original.rawFields[field]);
  }
  assert.equal(cleanBibtex(output, options).output, output);
  const unprotected = cleanBibtex(source, { ...options, protectSpecialChars: false });
  assert.deepEqual(parseBibtex(unprotected.output).entries[0].rawFields, original.rawFields);
});

test('sorts by year, author, citation key, or original order', () => {
  const source = `@misc{m, author = {Jan Doe}}
@misc{Z, author = {A Adams}, year = 2024}
@misc{b, author = {A Baker}, year = 2020}
@misc{a, author = {A Abel}, year = 2024}`;
  for (const [sortBy, keys] of [
    ['year-desc', ['Z', 'a', 'b', 'm']], ['year-asc', ['b', 'Z', 'a', 'm']],
    ['author-asc', ['a', 'Z', 'b', 'm']], ['key-asc', ['a', 'b', 'm', 'Z']],
    ['original', ['m', 'Z', 'b', 'a']],
  ]) {
    const { output } = cleanBibtex(source, { sortBy, keyStyle: 'keep' });
    assert.deepEqual(parseBibtex(output).entries.map(({ key }) => key), keys, sortBy);
  }
  assert.deepEqual(parseBibtex(cleanBibtex(source, { keyStyle: 'keep' }).output).entries.map(({ key }) => key),
    ['Z', 'a', 'b', 'm']);
});

test('formats lowercase fields in canonical order with aligned assignments', () => {
  const source = '@MISC{Key, ZETA={z}, URL={u}, MONTH=jan, YEAR=2020, TITLE={T}, AUTHOR={A}, DOI={d}}';
  const { output } = cleanBibtex(source, { keyStyle: 'keep' });
  assert.equal(output, [
    '@misc{Key,', '  author = {A},', '  title  = {T},', '  year   = 2020,',
    '  doi    = {d},', '  url    = {u},', '  month  = jan,', '  zeta   = {z},', '}',
  ].join('\n'));
});

test('preserves macros and preambles while honoring comment, abstract, and URL options', () => {
  const source = `@string{pub = "Example"}
@preamble(pub)
@comment{Useful note}
@misc{one, title = {Example}, abstract = {Detailed}, url = {https://example.org}, publisher = pub}`;
  const defaults = parseBibtex(cleanBibtex(source).output);
  assert.deepEqual(defaults.passthrough.map(({ type }) => type), ['string', 'preamble']);
  assert.equal(defaults.entries[0].fields.abstract, 'Detailed');
  assert.equal(defaults.entries[0].fields.url, 'https://example.org');
  const result = parseBibtex(cleanBibtex(source, {
    preserveComments: true, removeAbstract: true, removeUrl: true,
  }).output);
  const blockContents = ({ type, raw }) => [type, raw];
  assert.deepEqual(result.passthrough.map(blockContents), parseBibtex(source).passthrough.map(blockContents));
  assert.deepEqual({ ...result.entries[0].fields }, { title: 'Example', publisher: 'pub' });
});

test('lints required fields per reference type and reports standardized keys and source lines', () => {
  const cases = [
    ['article', 'journal'], ['inproceedings', 'booktitle'], ['conference', 'booktitle'],
    ['book', 'publisher'], ['incollection', 'publisher'], ['phdthesis', 'school'],
    ['mastersthesis', 'school'], ['techreport', 'institution'], ['unpublished', 'note'],
  ];
  const source = cases.map(([type, field], index) =>
    '@' + type + '{key' + index + ', author = {J Smith}, title = {Subject' + index +
    '}, year = 2024, ' + (type === 'incollection' ? 'booktitle = {Proceedings}, ' : '') +
    field + ' = {{ }}}'
  ).join('\n');
  const { warnings, stats } = cleanBibtex(source);
  assert.equal(stats.missingFieldWarnings, cases.length);
  assert.deepEqual(warnings.filter(({ code }) => code === 'MISSING_REQUIRED_FIELD'),
    cases.map(([type, field], index) => {
      const key = 'Smith2024Subject' + index;
      return {
        level: 'warning', code: 'MISSING_REQUIRED_FIELD', key, line: index + 1,
        message: key + ' (@' + type + '): add missing required field ' + field + '.',
      };
    }));
});

test('accepts a book editor instead of an author and allows sparse misc or custom entries', () => {
  const source = `@book{edited, editor = {J Smith}, title = {Studies}, publisher = {Press}, year = 2022}
@book{incomplete, author = {}, editor = { }, title = {Other studies}, publisher = {Press}, year = 2022}
@misc{misc,}
@dataset{custom,}`;
  const result = cleanBibtex(source, { keyStyle: 'keep' });
  assert.equal(result.stats.missingFieldWarnings, 1);
  assert.deepEqual(result.warnings, [{
    level: 'warning', code: 'MISSING_REQUIRED_FIELD', key: 'incomplete', line: 2,
    message: 'incomplete (@book): add missing required field author or editor.',
  }]);
});

test('returns zero stats for empty input and forwards parser diagnostics', () => {
  assert.deepEqual(cleanBibtex('% comment only'), {
    output: '', keyMap: [], warnings: [],
    stats: { inputEntries: 0, outputEntries: 0, duplicatesRemoved: 0, keysRenamed: 0, missingFieldWarnings: 0 },
  });
  const source = '@misc{broken, title =\n@misc{valid, title = {Kept}}';
  const result = cleanBibtex(source, { keyStyle: 'keep' });
  assert.deepEqual(result.warnings, parseBibtex(source).warnings);
  assert.equal(result.stats.inputEntries, 1);
  assert.equal(parseBibtex(result.output).entries[0].key, 'valid');
});
