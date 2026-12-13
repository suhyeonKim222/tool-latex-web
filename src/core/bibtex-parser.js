// Read a literal or an opaque comment without interpreting LaTeX commands.
function groupEnd(text, start) {
  const open = text[start];
  const close = open === "(" ? ")" : open === "{" ? "}" : '"';
  let braces = 0;
  let parentheses = 0;
  for (let i = start + 1; i < text.length; i++) {
    const char = text[i];
    if (char === "\\") {
      i++;
    } else if (char === "{") {
      braces++;
    } else if (char === "}" && braces) {
      braces--;
    } else if (!braces) {
      if (open === "(" && char === "(") parentheses++;
      else if (char === close && !parentheses) return i + 1;
      else if (char === close) parentheses--;
      else if (char === "}") throw new SyntaxError("Unexpected closing brace.");
    }
  }
  throw new SyntaxError('Unclosed group, expected ' + close + '.');
}

function readBlock(text, start, line) {
  let pos = start + 1;
  const word = /[^\s{}()",=#%@]+/y;

  function skipSpace() {
    while (pos < text.length) {
      if (text[pos] === "%") {
        while (pos < text.length && !/[\r\n]/.test(text[pos])) pos++;
      } else if (/\s/.test(text[pos])) pos++;
      else break;
    }
  }

  function take(char) {
    skipSpace();
    if (text[pos] !== char) return false;
    pos++;
    return true;
  }

  function requireChar(char) {
    if (!take(char)) throw new SyntaxError("Expected '" + char + "'.");
  }

  function token(label) {
    skipSpace();
    word.lastIndex = pos;
    const match = word.exec(text);
    if (!match) throw new SyntaxError("Expected " + label + ".");
    pos = word.lastIndex;
    return match[0];
  }

  function value() {
    skipSpace();
    const begin = pos;
    const parts = [];
    let end;
    do {
      skipSpace();
      if (text[pos] === "{" || text[pos] === '"') {
        const from = pos;
        pos = groupEnd(text, pos);
        parts.push(text.slice(from + 1, pos - 1));
      } else {
        parts.push(token("a field value"));
      }
      end = pos;
    } while (take("#"));
    return { content: parts.join(""), raw: text.slice(begin, end) };
  }

  const type = token("an entry type").toLowerCase();
  const close = take("{") ? "}" : take("(") ? ")" : null;
  if (!close) throw new SyntaxError("Expected '{' or '(' after the entry type.");

  if (type === "comment" || type === "string" || type === "preamble") {
    if (type === "comment") {
      pos = groupEnd(text, pos - 1);
    } else {
      if (type === "string") {
        token("a string name");
        requireChar("=");
      }
      value();
      take(",");
      requireChar(close);
    }
    return { end: pos, block: { type, raw: text.slice(start, pos), line } };
  }

  const key = token("a citation key");
  const fields = Object.create(null);
  const rawFields = Object.create(null);
  requireChar(",");
  while (!take(close)) {
    const name = token("a field name or '" + close + "'").toLowerCase();
    if (Object.hasOwn(fields, name)) throw new SyntaxError("Duplicate field '" + name + "'.");
    requireChar("=");
    const { content, raw } = value();
    fields[name] = content;
    rawFields[name] = raw;
    if (!take(",")) {
      requireChar(close);
      break;
    }
  }
  return { end: pos, entry: { type, key, fields, rawFields, line } };
}

/**
 * Parse references and preserve special blocks in source order.
 * fields joins literal contents and bare tokens without expanding macros.
 * rawFields retains delimiters and # expressions for lossless formatting.
 * @param {string} rawBib
 */
export function parseBibtex(rawBib) {
  const entries = [];
  const passthrough = [];
  const warnings = [];
  const markers = /%[^\r\n]*|@/g;
  let line = 1;
  let counted = 0;
  let match;
  while ((match = markers.exec(rawBib))) {
    if (match[0] !== "@" || /[\w.]/.test(rawBib[match.index - 1] ?? "")) continue;
    line += rawBib.slice(counted, match.index).match(/\r\n?|\n/g)?.length ?? 0;
    counted = match.index;
    try {
      const { entry, block, end } = readBlock(rawBib, match.index, line);
      if (entry) entries.push(entry);
      else passthrough.push(block);
      markers.lastIndex = end;
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      // Resume at the next marker, even if an unclosed value consumed it.
      warnings.push({ level: "error", code: "MALFORMED_ENTRY", line, message: error.message });
    }
  }
  return { entries, passthrough, warnings };
}
