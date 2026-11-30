// Names in place of account ids in the verdict reasons (display only). The stored verdict line
// keeps the account id; this module only finds the id in the three fixed reason forms that name a
// person, so the panel can show the UI Kit User component (name and picture) in its place:
//   acs_recorded: "... (audit seq N, by <id>)"
//   pr_link:      "PR #N linked by <id> (audit seq M)"
//   human_signoff: "...: signed off by <id> at <time> (audit seq N)"
// Any other line, and any line whose person is not one token of account-id characters, stays
// text as it is.

const ID = '([A-Za-z0-9:_-]+)';
const FORMS = [
  new RegExp(`^(acs_recorded: the ACs match the audited record \\(audit seq \\d+, by )${ID}(\\))$`),
  new RegExp(`^(pr_link: PR #\\d+ linked by )${ID}( \\(audit seq \\d+\\))$`),
  new RegExp(`^(human_signoff: .*: signed off by )${ID}( at \\S+ \\(audit seq \\d+\\))$`),
];

// { before, accountId, after } for a line of a fixed form; null for any other line.
export function splitPersonLine(line) {
  if (typeof line !== 'string') return null;
  for (const re of FORMS) {
    const m = re.exec(line);
    if (m) return { before: m[1], accountId: m[2], after: m[3] };
  }
  return null;
}
