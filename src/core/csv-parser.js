const delimiters = [",", "\t", ";"];

function normalize(text) {
  return text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
}

// Count only separators outside quoted fields, including across physical lines.
function inferDelimiter(text) {
  const scores = delimiters.map(() => ({ frequencies: new Map(), mode: 0, rows: 0, header: 0 }));
  const counts = [0, 0, 0];
  let quoted = false;
  let start = 0;
  let records = 0;
  for (let i = 0; i <= text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') i++;
      else quoted = !quoted;
    } else if (!quoted && delimiters.includes(char)) {
      counts[delimiters.indexOf(char)]++;
    } else if (i === text.length || (!quoted && char === "\n")) {
      if (i > start) {
        counts.forEach((count, index) => {
          if (!count) return;
          const score = scores[index];
          const frequency = (score.frequencies.get(count) ?? 0) + 1;
          score.frequencies.set(count, frequency);
          score.mode = Math.max(score.mode, frequency);
          score.rows++;
          if (!records) score.header = count;
        });
        records++;
        counts.fill(0);
      }
      start = i + 1;
    }
  }

  // Prefer repeated widths, then coverage and the header width. Comma wins ties.
  const ranked = scores.map((score, i) => ({ ...score, delimiter: delimiters[i] }));
  ranked.sort((a, b) => b.mode - a.mode || b.rows - a.rows || b.header - a.header);
  return ranked[0].delimiter;
}

export function detectDelimiter(rawText) {
  return inferDelimiter(normalize(rawText));
}

export function parseCsv(rawText, { delimiter = "auto" } = {}) {
  const text = normalize(rawText);
  if (delimiter === "auto") delimiter = inferDelimiter(text);
  if (!delimiters.includes(delimiter)) throw new RangeError("Unsupported delimiter");

  const rows = [];
  const warnings = [];
  let row = [];
  let field = "";
  let quoted = false;
  let line = 1;
  let rowLine = 1;
  let width = 0;
  // Strip record terminators only. Quoted empty fields and trailing delimiters count.
  let end = text.length;
  while (end && text[end - 1] === "\n") end--;
  if (!end) return { rows, delimiter, warnings };

  for (let i = 0; i <= end; i++) {
    const char = i === end ? undefined : text[i];
    if (quoted && char !== undefined) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        if (char === "\n") line++;
        field += char;
      }
    } else if (char === '"' && field === "") {
      quoted = true;
    } else if (char === delimiter) {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === undefined) {
      if (quoted) {
        warnings.push({ level: "warning", code: "UNCLOSED_QUOTE", line: rowLine,
          message: "Quoted field reaches the end of the input without a closing quote." });
      }
      row.push(field);
      width = Math.max(width, row.length);
      if (rows.length && row.length !== rows[0].length) {
        warnings.push({ level: "warning", code: "RAGGED_ROW", line: rowLine,
          message: "Expected " + rows[0].length + " columns from the header, found " + row.length + "." });
      }
      rows.push(row);
      row = [];
      field = "";
      rowLine = ++line;
    } else {
      field += char;
    }
  }

  for (const cells of rows) {
    while (cells.length < width) cells.push("");
  }
  return { rows, delimiter, warnings };
}
