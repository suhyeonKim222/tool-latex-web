import { parseCsv } from "./csv-parser.js";
import { escapeLatex } from "./latex-escape.js";
import { computeColumnExtrema, formatNumericCell, parseNumericCell } from "./numeric-cell.js";

const tex = String.raw;

function alignment(value, fallback) {
  return ["l", "c", "r"].includes(value) ? value : fallback;
}

// Size the column from displayed values, including carries introduced by rounding.
function siFormat(cells) {
  let sign = "", integers = 1, decimals = 0, uncertainty = 0;
  let exponentSign = "", exponentDigits = 0;
  for (const { formatted } of cells) {
    const [mean, sd] = formatted.replace(/[,%]/g, "").split(" ± ");
    const [mantissa, exponent] = mean.split(/e/i);
    const [whole, fraction = ""] = mantissa.replace(/^[+-]/, "").split(".");
    if (/^[+-]/.test(mean)) sign = "-";
    integers = Math.max(integers, whole.length);
    decimals = Math.max(decimals, fraction.length);
    if (sd) {
      const [integer, fraction = ""] = sd.split(/[eE]/)[0].split(".");
      decimals = Math.max(decimals, fraction.length);
      uncertainty = Math.max(uncertainty, integer.replace(/^[+-]?0*/, "").length + fraction.length, 1);
    }
    if (exponent) {
      if (/^[+-]/.test(exponent)) exponentSign = "-";
      exponentDigits = Math.max(exponentDigits, exponent.replace(/^[+-]/, "").length);
    }
  }
  const spread = uncertainty ? `(${uncertainty})` : "";
  const power = exponentDigits ? `e${exponentSign}${exponentDigits}` : "";
  return `S[table-format=${sign}${integers}.${decimals}${spread}${power}]`;
}

function renderCell(cell, rank, si, text) {
  if (cell.kind === "text") return text(cell.raw);
  const standard = cell.formatted.replace(" ± ", tex` $\pm$ `).replace("%", tex`\%`);
  // Protect underlined material from the S column's number parser.
  if (cell.value === rank.secondBest) {
    const underlined = tex`\underline{${standard}}`;
    return si ? `{${underlined}}` : underlined;
  }
  const bold = cell.value === rank.best;
  if (!si) return bold ? tex`\textbf{${standard}}` : standard;
  const number = cell.formatted.replaceAll(",", "").replace(" ± ", tex` \pm `).replace("%", tex`{\%}`);
  return bold ? tex`\bfseries ${number}` : number;
}

function preamble(useSiunitx) {
  const lines = [tex`% Required packages: \usepackage{booktabs}`];
  if (useSiunitx) {
    lines.push(tex`% \usepackage{siunitx}`,
      tex`% \sisetup{detect-weight=true, mode=text, separate-uncertainty=true}`);
  }
  return lines;
}

/** Convert a header row and subsequent data rows. Stats exclude the header. */
export function convertCsvToBooktabs(rawCsv, options = {}) {
  const {
    style = "ieee", decimals = "keep", useSiunitx = false, twoColumn = false,
    caption = "Experimental results summary.", label = "tab:results",
    includePreambleComment = true, textAlign, numericAlign,
  } = options;
  const { rows, delimiter, warnings } = parseCsv(rawCsv, options);
  const [headers = [], ...data] = rows;
  const stats = { rows: data.length, cols: headers.length, delimiter, boldedCells: 0 };
  if (!headers.length) return { output: "", stats, warnings };

  function escape(value) {
    if (options.escapeLatex === false) return value;
    return escapeLatex(value).replace(/↑/g, tex`$\uparrow$`).replace(/↓/g, tex`$\downarrow$`);
  }
  function text(value) {
    const content = escape(value);
    return useSiunitx ? `{${content}}` : content;
  }

  const matrix = data.map(row => row.map(raw => {
    const cell = parseNumericCell(raw);
    cell.formatted = formatNumericCell(cell, decimals);
    return cell;
  }));
  const ranks = computeColumnExtrema(matrix, headers, options);
  const columns = headers.map((_, col) => {
    stats.boldedCells += ranks[col].bestRows.length;
    const cells = matrix.map(row => row[col]).filter(cell => cell.raw.trim());
    const numbers = cells.filter(cell => cell.kind !== "text");
    if (!numbers.length || numbers.length * 2 < cells.length) return alignment(textAlign, "l");
    return useSiunitx ? siFormat(numbers) : alignment(numericAlign, "r");
  });

  const lines = includePreambleComment ? preamble(useSiunitx) : [];
  const environment = twoColumn ? "table*" : "table";
  const nature = style === "nature";
  if (style !== "minimal") {
    const title = nature ? tex`\textbf{${escape(caption)}}` : escape(caption);
    const key = label.trim().replace(/[^a-zA-Z0-9:._-]+/g, "-") || "tab:results";
    lines.push(tex`\begin{${environment}}[${nature ? "htbp" : "t"}]`, tex`\centering`,
      tex`\caption{${title}}`, tex`\label{${key}}`);
  }
  lines.push(tex`\begin{tabular}{${columns.join("")}}`, tex`\toprule`,
    headers.map(text).join(" & ") + tex` \\`, tex`\midrule`);
  for (const row of matrix) {
    const cells = row.map((cell, col) => renderCell(cell, ranks[col], columns[col].startsWith("S"), text));
    lines.push(cells.join(" & ") + tex` \\`);
  }
  lines.push(tex`\bottomrule`, tex`\end{tabular}`);
  if (style !== "minimal") {
    if (nature && options.footnote) lines.push("% " + options.footnote.replace(/[\r\n]+/g, " "));
    lines.push(tex`\end{${environment}}`);
  }
  return { output: lines.join("\n"), stats, warnings };
}
