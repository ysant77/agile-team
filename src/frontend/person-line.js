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

// The panel's layout of such a line (review of 30 Nov, development 5.21.0: three narrow columns
// read badly at about 280 px). The check line without the person comes first, on one full-width
// line; the next line is the role and the person. The stored line does not change.
//   "acs_recorded: the ACs match the audited record (audit seq 31)"   then "Recorded by" <person>
//   "pr_link: PR #17 (audit seq 1)"                                    then "Linked by" <person>
//   "human_signoff: money_semantics: signed off at <time> (audit seq 9)" then "Signed off by" <person>
const ROLES = [
  { re: /^acs_recorded: the ACs match the audited record \(audit seq (\d+), by ([A-Za-z0-9:_-]+)\)$/, text: (m) => `acs_recorded: the ACs match the audited record (audit seq ${m[1]})`, role: 'Recorded by', id: 2 },
  { re: /^pr_link: PR #(\d+) linked by ([A-Za-z0-9:_-]+) \(audit seq (\d+)\)$/, text: (m) => `pr_link: PR #${m[1]} (audit seq ${m[3]})`, role: 'Linked by', id: 2 },
  { re: /^(human_signoff: .*): signed off by ([A-Za-z0-9:_-]+) at (\S+) \(audit seq (\d+)\)$/, text: (m) => `${m[1]}: signed off at ${m[3]} (audit seq ${m[4]})`, role: 'Signed off by', id: 2 },
];

// { text, role, accountId } for a line of a fixed form; null for any other line.
export function personDisplay(line) {
  if (!splitPersonLine(line)) return null;
  for (const r of ROLES) {
    const m = r.re.exec(line);
    if (m) return { text: r.text(m), role: r.role, accountId: m[r.id] };
  }
  return null;
}
