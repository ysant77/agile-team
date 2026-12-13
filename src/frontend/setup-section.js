// The setup steps of the issue panel (review of 30 Nov): 1. record the acceptance criteria,
// 2. link the pull request, 3. claim. Written with React.createElement and given the UI Kit
// components as an argument, so a unit test can read every text a person sees
// (test/panel-first-contact.test.js). Presentation only: the actions and the verdict do not change.

import React from 'react';
import { acEditorText } from '../ticket-spec.js';
import { kit, styles } from './kit.js';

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
  const k = kit(ui);
  const { Box, Button, DynamicTable, Heading, Inline, SectionMessage, Stack, Text, TextArea, Textfield } = k;
  const s = styles(k.xcss);
  const list = Array.isArray(acs) ? acs : [];
  const boxText = acText ?? acEditorText(list);
  // Steps 2 and 3 start under a thin rule, so the three steps read as one sequence.
  const step = (key, first, ...body) => h(Box, { key, xcss: first ? undefined : s.divider }, h(Stack, { space: 'space.100' }, ...body));
  return h(Stack, { space: 'space.200' },
    step('acs', true,
      h(Heading, { as: 'h4', size: 'xsmall' }, '1. Edit the acceptance criteria'),
      list.length === 0
        ? h(SectionMessage, { key: 'noacs', appearance: 'warning' }, h(Text, null, 'No acceptance criteria with checks yet. A "done" claim will be contradicted.'))
        : h(DynamicTable, {
          key: 'table',
          // The check sits under its statement: a long test name cannot be wrapped, and in a
          // column of its own it squeezed the statement into a narrow strip.
          head: { cells: [{ key: 'id', content: 'AC', width: 10 }, { key: 's', content: 'Statement and check', width: 90 }] },
          rows: list.map((a) => ({ key: a.acId, cells: [
            { key: 'id', content: a.acId },
            { key: 's', content: h(Stack, { space: 'space.050' },
              h(Text, null, a.statement),
              h(k.Code, null, `${a.check?.type}(${(a.check?.args ?? []).join(', ')})`)) }] })),
        }),
      h(Text, { size: 'small' }, 'One line for each AC: "AC1 | statement | test_passes(test_name)". A person who is not the claimant records them.'),
      h(Text, { size: 'small', color: 'color.text.subtle' }, PANEL_HELP),
      h(TextArea, { placeholder: AC_EXAMPLE, value: boxText, onChange: (e) => onAcText(e.target.value) }),
      h(Inline, null, h(Button, { appearance: 'primary', onClick: onSave, isDisabled: !boxText.trim() }, 'Save and record')),
      h(ActionMessage, { message, source: 'acs', ui })),
    step('pr', false,
      h(Heading, { as: 'h4', size: 'xsmall' }, '2. Linked pull request'),
      prLink
        // The person sits on the first line with the PR; the audit note follows on its own line,
        // so it does not break in the middle after the person's name.
        ? h(Stack, { key: 'link', space: 'space.050' },
          h(Inline, { space: 'space.075', alignBlock: 'center', shouldWrap: true },
            h(Text, null, `PR #${prLink.prNumber}, linked by`),
            h(Person, { accountId: prLink.by, ui })),
          h(Text, { size: 'small', color: 'color.text.subtle' }, `(audit seq ${prLink.auditSeq})${prLink.count > 1 ? `; ${prLink.count} links, the latest counts` : ''}. A claim counts it only when the claimant did not make it.`))
        : h(Text, { key: 'nolink', size: 'small' }, 'No linked PR. A claim finds a PR whose title or branch names the work item key; or link it here. A person who is not the claimant links it.'),
      h(Textfield, { placeholder: 'PR number or GitHub URL, for example 17', value: prRef, onChange: (e) => onPrRef(e.target.value) }),
      h(TextArea, { placeholder: 'Reason (at least 5 characters)', value: prReason, onChange: (e) => onPrReason(e.target.value) }),
      h(Inline, null, h(Button, { onClick: onLink, isDisabled: !String(prRef).trim() || String(prReason).trim().length < 5 }, 'Link PR')),
      h(ActionMessage, { message, source: 'pr', ui })),
    step('claim', false,
      h(Heading, { as: 'h4', size: 'xsmall' }, '3. Claim'),
      h(Text, { size: 'small' }, 'When the pull request is merged, a person who is not the claimant has done steps 1 and 2, and the claimant comments "claim: done" on this work item. The verdict comes in about 15 s.')));
}
