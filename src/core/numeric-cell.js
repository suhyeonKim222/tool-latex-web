const scalar = /[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/;
const pattern = new RegExp("^(" + scalar.source + ")(?:\\s*(?:±|\\+/?-)\\s*(" +
  scalar.source + "))?\\s*(%?)$");

function ungroup(token) {
  return token.replaceAll(",", "");
}

export function parseNumericCell(rawCell) {
  const raw = String(rawCell ?? "");
  const match = pattern.exec(raw.trim());
  if (match) {
    const value = Number(ungroup(match[1]));
    const sd = match[2] === undefined ? null : Number(ungroup(match[2]));
    if (Number.isFinite(value) && (sd === null || Number.isFinite(sd))) {
      return { kind: sd === null ? "number" : "uncertainty", value, sd, suffix: match[3], raw };
    }
  }
  return { kind: "text", value: null, sd: null, suffix: "", raw };
}

// Format decimal strings directly so binary floating point cannot move a half tie.
const formats = Array.from({ length: 5 }, (_, digits) => new Intl.NumberFormat("en-US", {
  useGrouping: false,
  minimumFractionDigits: digits,
  maximumFractionDigits: digits,
  roundingMode: "halfExpand",
  signDisplay: "negative",
}));

/** Return plain text. The table generator handles LaTeX markup and escaping. */
export function formatNumericCell(parsed, decimals = "keep") {
  if (parsed.kind === "text") return parsed.raw;
  const [, mean, sd] = pattern.exec(parsed.raw.trim());
  const format = (token) => decimals === "keep" ? token : formats[decimals].format(ungroup(token));
  return format(mean) + (sd === undefined ? "" : " ± " + format(sd)) + parsed.suffix;
}

function directionFor(header, mode) {
  if (mode !== "auto") return mode;
  if (header.includes("↑")) return "max";
  return /↓|\(lower\)|loss|error|err|mae|rmse|mse|wer|latency|time|perplexity|ppl/i.test(header)
    ? "min" : "max";
}

/**
 * Accept data rows of raw or parsed cells, excluding the header.
 * Row indices are zero-based. Second best means the next distinct value.
 */
export function computeColumnExtrema(matrix, headers, {
  highlightMode = "auto", columnDirections = {}, underlineSecondBest = false,
} = {}) {
  return headers.map((header, col) => {
    const direction = columnDirections[col] ?? directionFor(header, highlightMode);
    const result = {
      direction, best: null, worst: null, secondBest: null,
      bestRows: [], worstRows: [], secondBestRows: [],
    };
    if (direction === "none") return result;

    const better = (a, b) => direction === "min" ? a < b : a > b;
    matrix.forEach((row, index) => {
      const cell = row[col];
      const { value } = cell?.kind ? cell : parseNumericCell(cell);
      if (value === null) return;

      if (result.worst === null || better(result.worst, value)) {
        result.worst = value;
        result.worstRows = [];
      }
      if (value === result.worst) result.worstRows.push(index);

      if (result.best === null || better(value, result.best)) {
        if (underlineSecondBest) {
          result.secondBest = result.best;
          result.secondBestRows = result.bestRows;
        }
        result.best = value;
        result.bestRows = [];
      }
      if (value === result.best) {
        result.bestRows.push(index);
      } else if (underlineSecondBest) {
        if (result.secondBest === null || better(value, result.secondBest)) {
          result.secondBest = value;
          result.secondBestRows = [];
        }
        if (value === result.secondBest) result.secondBestRows.push(index);
      }
    });
    return result;
  });
}
