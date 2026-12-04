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

// A display name is one line of plain text: no line break (it could add a fake check line) and no
// square bracket (it could add a fake verdict marker).
function clean(name) {
  if (typeof name !== 'string') return null;
  const s = name.replace(/[\r\n\t]+/g, ' ').replace(/[[\]]/g, '').trim().slice(0, 80);
  return s || null;
}

// The comment text with each account id of a fixed form replaced. lookup(accountId) gives the
// display name or null; it may throw. It is called once for each person. Never throws.
export async function namePeople(text, { lookup, claimant = null } = {}) {
  if (typeof text !== 'string') return text;
  const ids = new Set();
  for (const re of FORMS) for (const m of text.matchAll(re)) ids.add(m[2]);
  if (!ids.size) return text;
  const names = new Map();
  for (const id of ids) {
    let name = null;
    try {
      name = typeof lookup === 'function' ? clean(await lookup(id)) : null;
    } catch {
      name = null;
    }
    names.set(id, name ?? (id === claimant ? 'the claimant' : 'another person'));
  }
  let out = text;
  for (const re of FORMS) out = out.replace(re, (_m, before, id, after) => `${before}${names.get(id)}${after}`);
  return out;
}
