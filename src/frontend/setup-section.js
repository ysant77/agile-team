// The setup steps of the issue panel (review of 30 Nov): 1. record the acceptance criteria,
// 2. link the pull request, 3. claim. Written with React.createElement and given the UI Kit
// components as an argument, so a unit test can read every text a person sees
// (test/panel-first-contact.test.js). Presentation only: the actions and the verdict do not change.

import React from 'react';
import { acEditorText } from '../ticket-spec.js';

const h = React.createElement;

export const NO_CLAIMS_TEXT = 'No claims yet. Comment "claim: done" to verify.';

export const PANEL_HELP = '"Save and record" saves the AC lines in this box and records them in your name: '
  + 'this is all that a claim needs. "Record these ACs" (at the end of the panel) records the ACs that are '
  + 'already on the work item, for example from the PM agent, with no change. "Approve requirement" notes '
  + 'your approval of the requirement with a reason; a claim does not need it.';

const AC_EXAMPLE = 'Example: AC1 | GET /api/customers returns the customers sorted by name | test_passes(test_customers_are_sorted_by_name)';

// The order of the panel sections. With no verdict, the setup steps come first; the approval, the
// old-test approval and the discovery finding are always last. The recorded samples come after the
// setup, so the work item's own verdict, when there is one, stays above them and is never hidden.
export function panelSections(hasVerdict) {
  return ['notChecked', ...(hasVerdict ? ['verdict'] : []), 'setup', 'sample', 'signoff', 'verdicts', 'drafts', 'reviews', 'approval', 'oldTest', 'finding'];
}

// The message of an action, shown beside the button that made it. `source` names the button.
export function ActionMessage({ message, source, ui }) {
  if (!message || message.source !== source) return null;
  const { SectionMessage, Text } = ui;
  return h(SectionMessage, { appearance: message.appearance }, h(Text, null, message.text));
}

// A person, by the UI Kit User component (name and picture) when it is given; else the account id.
export function Person({ accountId, ui }) {
  return ui.User ? h(ui.User, { accountId }) : h(ui.Text, null, accountId);
}

export function SetupSection({ acs, acText, onAcText, onSave, prLink, prRef, prReason, onPrRef, onPrReason, onLink, message, ui }) {
  const { Button, DynamicTable, Heading, Inline, SectionMessage, Stack, Text, TextArea, Textfield } = ui;
  const list = Array.isArray(acs) ? acs : [];
  const boxText = acText ?? acEditorText(list);
  return h(Stack, { space: 'space.200' },
    h(Stack, { space: 'space.100' },
      h(Heading, { as: 'h3' }, '1. Edit the acceptance criteria'),
      list.length === 0
        ? h(SectionMessage, { key: 'noacs', appearance: 'warning' }, h(Text, null, 'No acceptance criteria with checks yet. A "done" claim will be contradicted.'))
        : h(DynamicTable, {
          key: 'table',
          head: { cells: [{ key: 'id', content: 'AC' }, { key: 's', content: 'Statement' }, { key: 'c', content: 'Check' }] },
          rows: list.map((a) => ({ key: a.acId, cells: [
            { key: 'id', content: a.acId }, { key: 's', content: a.statement },
            { key: 'c', content: `${a.check?.type}(${(a.check?.args ?? []).join(', ')})` }] })),
        }),
      h(Text, null, 'One line for each AC: "AC1 | statement | test_passes(test_name)". A person who is not the claimant records them.'),
      h(Text, null, PANEL_HELP),
      h(TextArea, { placeholder: AC_EXAMPLE, value: boxText, onChange: (e) => onAcText(e.target.value) }),
      h(Inline, null, h(Button, { appearance: 'primary', onClick: onSave, isDisabled: !boxText.trim() }, 'Save and record')),
      h(ActionMessage, { message, source: 'acs', ui })),
    h(Stack, { space: 'space.100' },
      h(Heading, { as: 'h3' }, '2. Linked pull request'),
      prLink
        ? h(Inline, { key: 'link', space: 'space.050' },
          h(Text, null, `PR #${prLink.prNumber}, linked by`),
          h(Person, { accountId: prLink.by, ui }),
          h(Text, null, `(audit seq ${prLink.auditSeq})${prLink.count > 1 ? `; ${prLink.count} links, the latest counts` : ''}. A claim counts it only when the claimant did not make it.`))
        : h(Text, { key: 'nolink' }, 'No linked PR. A claim finds a PR whose title or branch names the work item key; or link it here. A person who is not the claimant links it.'),
      h(Textfield, { placeholder: 'PR number or GitHub URL, for example 17', value: prRef, onChange: (e) => onPrRef(e.target.value) }),
      h(TextArea, { placeholder: 'Reason (at least 5 characters)', value: prReason, onChange: (e) => onPrReason(e.target.value) }),
      h(Inline, null, h(Button, { onClick: onLink, isDisabled: !String(prRef).trim() || String(prReason).trim().length < 5 }, 'Link PR')),
      h(ActionMessage, { message, source: 'pr', ui })),
    h(Stack, { space: 'space.100' },
      h(Heading, { as: 'h3' }, '3. Claim'),
      h(Text, null, 'When the pull request is merged, a person who is not the claimant has done steps 1 and 2, and the claimant comments "claim: done" on this work item. The verdict comes in about 15 s.')));
}
