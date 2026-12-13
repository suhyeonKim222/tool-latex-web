const latexEscapes = {
  '\\': '\\textbackslash{}',
  '{': '\\{',
  '}': '\\}',
  '&': '\\&',
  '%': '\\%',
  '$': '\\$',
  '#': '\\#',
  '_': '\\_',
  '~': '\\textasciitilde{}',
  '^': '\\textasciicircum{}',
};

/**
 * Escape plain text before adding any generated LaTeX commands.
 * @param {string} text
 * @returns {string}
 */
export function escapeLatex(text) {
  return text.replace(/[\\{}&%$#_~^]/g, (character) => latexEscapes[character]);
}

// Match identifiers and existing escapes before matching a bare special character.
// Pairing backslashes keeps a character after an even run eligible for protection.
const bibtexTokens = /\b(?:(?:https?|ftp):\/\/|www\.|(?:doi:\s*)?10\.\d{4,9}\/)[^\s<>{}"\\]+|\\[\\&%#_]|[&%#_]/gi;

/**
 * Protect special characters in BibTeX prose while preserving inline URLs and DOIs.
 * Callers can pass verbatim fields through unchanged.
 * @param {string} value
 * @returns {string}
 */
export function protectBibtexValue(value) {
  return value.replace(bibtexTokens, (token) => token.length === 1 ? '\\' + token : token);
}
