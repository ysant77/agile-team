// Names in place of account ids in the verdict comment (display only, 4 Dec 2026). The panel shows
// a person with the UI Kit User component (src/frontend/person-line.js); a Jira comment is plain
// text, so the comment gets the person's display name, or a neutral role word when the name is
// not available. The stored verdict record and the audit events keep the account id.
//
// Only the fixed forms that put an account id into a line are changed: the check reasons of
// acs_recorded, pr_link and human_signoff (src/verifier/checks.js, src/pr-link.js) and the two
// person lines of the evidence record (src/verifier/evidence.js). Any other text stays as it is.

const ID = '([A-Za-z0-9:_-]+)';
const FORMS = [
  new RegExp(`(\\(audit seq \\d+, by )${ID}(\\))`, 'g'),
  new RegExp(`(linked by )${ID}( \\(audit seq \\d+\\))`, 'g'),
  new RegExp(`(signed off by )${ID}( at \\S+ \\(audit seq \\d+\\))`, 'g'),
  new RegExp(`^(- adopted check \\S+ for \\S+ by )${ID}(: )`, 'gm'),
  new RegExp(`^(- human decision by )${ID}( \\(audit seq \\d+\\))`, 'gm'),
];

// The longest name in a comment, in characters (code points).
const MAX_NAME = 80;
// The time limit of one name lookup. A lookup that does not answer gives the role word.
const LOOKUP_MS = 3000;

// A display name is untrusted text (review of 7 Dec 2026, CG-02). It becomes one line of plain
// text: each control, format (bidi and zero-width), line or paragraph separator and lone surrogate
// becomes a space; square brackets (a verdict marker) and backslashes (Jira text turns a literal
// backslash-n into a line break, src/text.js) are removed; spaces are joined; at most MAX_NAME
// characters, cut between characters. Null when nothing is left.
export function cleanName(name) {
  if (typeof name !== 'string') return null;
  const s = name
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Cs}]/gu, ' ')
    .replace(/[[\]\\]/g, '')
    .replace(/\s+/gu, ' ')
    .trim();
  return Array.from(s).slice(0, MAX_NAME).join('').trim() || null;
}

// The lookup with a time limit. Null on no answer, an error or a time-out. Never throws.
async function lookupName(lookup, id, timeoutMs) {
  if (typeof lookup !== 'function') return null;
  let timer;
  try {
    const late = new Promise((resolve) => { timer = setTimeout(() => resolve(null), timeoutMs); });
    return cleanName(await Promise.race([Promise.resolve().then(() => lookup(id)), late]));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// The comment text with each account id of a fixed form replaced. lookup(accountId) gives the
// display name or null; it may throw or not answer. It is called once for each person. All
// replacements are found in the text as it was before any name went in, so a name that holds the
// text of a form is not replaced again. Never throws.
export async function namePeople(text, { lookup, claimant = null, timeoutMs = LOOKUP_MS } = {}) {
  if (typeof text !== 'string') return text;
  const hits = [];
  for (const re of FORMS) {
    for (const m of text.matchAll(re)) {
      const start = m.index + m[1].length;
      hits.push({ start, end: start + m[2].length, id: m[2] });
    }
  }
  if (!hits.length) return text;
  const names = new Map();
  for (const id of new Set(hits.map((h) => h.id))) {
    names.set(id, (await lookupName(lookup, id, timeoutMs)) ?? (id === claimant ? 'the claimant' : 'another person'));
  }
  hits.sort((a, b) => a.start - b.start);
  let out = '';
  let at = 0;
  for (const h of hits) {
    if (h.start < at) continue; // two forms on the same id: replace it once
    out += text.slice(at, h.start) + names.get(h.id);
    at = h.end;
  }
  return out + text.slice(at);
}
