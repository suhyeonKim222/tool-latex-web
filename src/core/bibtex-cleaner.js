import { parseBibtex } from "./bibtex-parser.js";
import { protectBibtexValue } from "./latex-escape.js";

const prose = new Set([
  "title", "journal", "booktitle", "publisher", "series", "address",
  "note", "organization", "institution", "school",
]);
const order = [
  "author", "editor", "title", "journal", "booktitle", "year", "volume",
  "number", "pages", "publisher", "doi", "url",
];
const stopwords = new Set(
  "a an the on of in for to and with from by at as towards toward using via into".split(" ")
);
const required = {
  article: ["author", "title", "journal", "year"],
  inproceedings: ["author", "title", "booktitle", "year"],
  conference: ["author", "title", "booktitle", "year"],
  book: ["author or editor", "title", "publisher", "year"],
  incollection: ["author", "title", "booktitle", "publisher", "year"],
  phdthesis: ["author", "title", "school", "year"],
  mastersthesis: ["author", "title", "school", "year"],
  techreport: ["author", "title", "institution", "year"],
  misc: [],
  unpublished: ["author", "title", "note"],
};

function nonempty(value = "") {
  return /[^\s{}]/.test(value);
}

function identifiers({ doi = "", title = "" }) {
  const id = doi.trim().toLowerCase().replace(/^doi:\s*/, "")
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//, "").trim();
  const name = title.toLowerCase().replace(/[{}]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, "").trim().replace(/\s+/g, " ");
  return [id && "doi:" + id, name && "title:" + name].filter(Boolean);
}

// Follow both identifiers through bridge entries before selecting a winner.
function deduplicateEntries(entries, warnings) {
  const groups = new Map();
  const links = entries.map(({ fields }, index) => identifiers(fields).map(id => {
    if (!groups.has(id)) groups.set(id, []);
    const group = groups.get(id);
    group.push(index);
    return group;
  }));
  const visited = new Set();
  const kept = new Set();
  for (const start of entries.keys()) {
    if (visited.has(start)) continue;
    const members = new Set([start]);
    let best = start;
    let score = -1;
    for (const i of members) {
      visited.add(i);
      const count = Object.values(entries[i].fields).filter(nonempty).length;
      if (count > score || (count === score && i < best)) {
        best = i;
        score = count;
      }
      for (const group of links[i]) {
        for (const other of group) members.add(other);
        group.length = 0;
      }
    }
    kept.add(best);
    for (const i of members) {
      if (i === best) continue;
      const { key, line } = entries[i];
      warnings.push({
        level: "info", code: "DUPLICATE_REMOVED", key, line,
        message: "Removed duplicate " + key + ". Kept " + entries[best].key + ".",
      });
    }
  }
  return entries.filter((_, i) => kept.has(i));
}

function latin(text) {
  return text.normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/\\(?:["'^~`=.]|[Huvckrbd](?![a-zA-Z]))\s*/g, "")
    .replace(/\\(?:aa|AA)\b/g, "a").replace(/\\([a-zA-Z]+)\b/g, (_, command) =>
      /^(?:ae|oe|ss|o|l|i|j)$/i.test(command) ? command : "")
    .replace(/[{}]/g, "").toLowerCase()
    .replace(/ß/g, "ss").replace(/æ/g, "ae").replace(/œ/g, "oe")
    .replace(/ø/g, "o").replace(/ł/g, "l").replace(/[đð]/g, "d").replace(/ı/g, "i");
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function surname(names = "") {
  // Only top-level commas and "and" delimit names, including corporate authors.
  let depth = 0;
  let last = 0;
  const text = names.trim();
  for (const match of text.matchAll(/\\.|[{},]|\s+and\s+|\s+/gi)) {
    const token = match[0];
    if (token === "{") depth++;
    else if (token === "}") depth--;
    else if (!depth && token === ",") return text.slice(0, match.index);
    else if (!depth && /^\s+and/i.test(token)) return text.slice(last, match.index);
    else if (!depth && /^\s/.test(token)) last = match.index + token.length;
  }
  return text.slice(last);
}

function keyParts(fields) {
  const name = latin(surname(fields.author || fields.editor));
  const author = (name.match(/[a-z0-9]+/g) ?? []).map(capitalize).join("") || "Anon";
  const year = fields.year?.match(/\b\d{4}\b/)?.[0];
  const words = latin(fields.title ?? "").match(/[a-z0-9]+/g) ?? [];
  const word = words.find(token => !stopwords.has(token)) ?? "untitled";
  return { author, year, base: author + (year ?? "nd") + capitalize(word) };
}

function suffix(n) {
  let result = "";
  while (n > 0) {
    n--;
    result = String.fromCharCode(97 + n % 26) + result;
    n = Math.floor(n / 26);
  }
  return result;
}

// Protect only literal content. A # between literals is a BibTeX operator.
function protectExpression(raw) {
  let depth = 0;
  let quoted = false;
  let start = 0;
  let result = "";
  for (let i = 0; i < raw.length; i++) {
    const char = raw[i];
    if (!depth && !quoted) {
      if (char === "%") {
        while (i < raw.length && !/[\r\n]/.test(raw[i])) i++;
      } else if (char === "{" || char === '"') {
        result += raw.slice(start, i + 1);
        start = i + 1;
        quoted = char === '"';
        depth = quoted ? 0 : 1;
      }
      continue;
    }
    if (char === "\\") i++;
    else if (char === "{") depth++;
    else if (char === "}") depth--;
    else if (char === '"' && !depth) quoted = false;
    if (!depth && !quoted) {
      result += protectBibtexValue(raw.slice(start, i));
      start = i;
    }
  }
  return result + raw.slice(start);
}

function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function formatEntry({ type, key, rawFields }, options) {
  const names = Object.keys(rawFields).filter(name =>
    !(options.removeAbstract && name === "abstract") && !(options.removeUrl && name === "url"));
  const rank = name => order.includes(name) ? order.indexOf(name) : order.length;
  names.sort((a, b) => rank(a) - rank(b) || compare(a, b));
  const width = names.reduce((max, name) => Math.max(max, name.length), 0);
  const lines = names.map(name => {
    const raw = rawFields[name];
    const value = options.protectSpecialChars !== false && prose.has(name)
      ? protectExpression(raw) : raw;
    return "  " + name.padEnd(width) + " = " + value + ",";
  });
  return ["@" + type + "{" + key + ",", ...lines, "}"].join("\n");
}

function sortEntries(entries, mode = "year-desc") {
  if (mode === "author-asc") entries.sort((a, b) => compare(a.author, b.author));
  if (mode === "key-asc") entries.sort((a, b) => compare(a.key.toLowerCase(), b.key.toLowerCase()));
  if (mode === "year-desc" || mode === "year-asc") {
    const direction = mode === "year-desc" ? -1 : 1;
    entries.sort((a, b) => !a.year || !b.year
      ? Number(Boolean(b.year)) - Number(Boolean(a.year))
      : direction * compare(a.year, b.year));
  }
}

/** Clean a BibTeX document, assigning keys in input order before sorting. */
export function cleanBibtex(rawBib, options = {}) {
  const { entries, passthrough, warnings } = parseBibtex(rawBib);
  const retained = options.deduplicate === false ? entries : deduplicateEntries(entries, warnings);
  const keyMap = [];
  const counts = new Map();
  const used = new Set();
  const stats = {
    inputEntries: entries.length, outputEntries: retained.length,
    duplicatesRemoved: entries.length - retained.length, keysRenamed: 0, missingFieldWarnings: 0,
  };
  const records = retained.map(entry => {
    const { type, fields, line } = entry;
    const { author, year, base } = keyParts(fields);
    let key = entry.key;
    if (options.keyStyle !== "keep") {
      const stem = ["lower", "lowercase"].includes(options.keyStyle) ? base.toLowerCase() : base;
      let n = counts.get(stem) ?? 0;
      do {
        key = stem + suffix(n++);
      } while (used.has(key));
      counts.set(stem, n);
      used.add(key);
    }
    keyMap.push({ from: entry.key, to: key });
    if (entry.key !== key) {
      stats.keysRenamed++;
      warnings.push({ level: "info", code: "KEY_RENAMED", key, line,
        message: "Renamed " + entry.key + " to " + key + "." });
    }
    for (const field of Object.hasOwn(required, type) ? required[type] : []) {
      if (field.split(" or ").some(name => nonempty(fields[name]))) continue;
      stats.missingFieldWarnings++;
      warnings.push({ level: "warning", code: "MISSING_REQUIRED_FIELD", key, line,
        message: key + " (@" + type + "): add missing required field " + field + "." });
    }
    return { ...entry, key, author, year };
  });
  sortEntries(records, options.sortBy);
  const blocks = passthrough.filter(block => block.type !== "comment" || options.preserveComments);
  const output = [...blocks.map(block => block.raw), ...records.map(entry => formatEntry(entry, options))]
    .join("\n\n");
  return { output, stats, warnings, keyMap };
}
