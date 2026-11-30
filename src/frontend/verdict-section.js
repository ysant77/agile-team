// The verdict section of the issue panel (src/verdict-view.js gives the view model). Written with
// React.createElement, not JSX, and given the UI Kit components as an argument, so a unit test
// can build the element tree and read every text a person sees (test/panel-render.test.js).

import React from 'react';
import { personDisplay } from './person-line.js';

const h = React.createElement;

// `heading` is "Verdict" for the work item's own verdict; the sample section (sample-section.js)
// gives its own heading, so a recorded sample is never titled as this work item's verdict.
export function VerdictSection({ view, ui, heading = 'Verdict' }) {
  const { Heading, Inline, Lozenge, SectionMessage, Stack, Text } = ui;
  if (!view) {
    return h(Stack, { space: 'space.100' },
      h(Heading, { as: 'h3' }, 'Verdict'),
      h(Text, null, 'No verdict yet. To get one: write the ACs under "Edit the acceptance criteria" and press "Save and record"; a person who is not the claimant links the pull request under "Linked pull request"; then the claimant comments "claim: done".'));
  }
  const at = (view.meta.at ?? '').slice(0, 16).replace('T', ' ');
  // A reason that names a person shows the check line on one full-width line, and under it the
  // role with the person's name and picture, when the UI Kit User component is given
  // (src/frontend/person-line.js). The stored line keeps the account id.
  const lines = (prefix, list) => list.map((line) => {
    const p = ui.User ? personDisplay(line) : null;
    if (!p) return h(Text, { key: `${prefix}-${line}` }, line);
    return h(Stack, { key: `${prefix}-${line}`, space: 'space.050' },
      h(Text, null, p.text),
      h(Inline, { space: 'space.100', alignBlock: 'center' }, h(Text, null, p.role), h(ui.User, { accountId: p.accountId })));
  });
  return h(Stack, { space: 'space.100' },
    h(Heading, { as: 'h3' }, heading),
    h(Inline, { space: 'space.100' },
      h(Lozenge, { appearance: view.tone, isBold: true }, view.label),
      h(Text, null, `${view.meta.claim ?? 'claim'} · head ${view.meta.head ?? 'unknown'} · ${at}`)),
    h(Text, { weight: 'bold' }, view.headline),
    h(Text, null, `Why: ${view.why}`),
    // Design change of 30 Nov: what a person must do comes directly after the reason, so it is
    // visible without a scroll.
    h(Heading, { as: 'h4' }, 'Human decision'),
    h(Text, null, view.human),
    ...(view.scope ? [h(Text, { key: 'scope' }, `Evidence scope: ${view.scope}`)] : []),
    ...(view.kinds ? [h(Text, { key: 'kinds' }, `Checks: ${view.kinds.verified} verified, ${view.kinds.contradicted} contradicted, ${view.kinds.unknown} unknown.`)] : []),
    h(Heading, { as: 'h4' }, 'Evidence levels'),
    ...(view.levels ?? []).map((l) => h(Text, { key: `l-${l.level}` }, `${l.level}: ${l.status}. ${l.detail}`)),
    h(Heading, { as: 'h4' }, 'What was proved'),
    ...(view.proved.length === 0 ? [h(Text, { key: 'p-none' }, 'Nothing was proved.')] : lines('p', view.proved)),
    ...(view.failed.length > 0 ? [h(Heading, { as: 'h4', key: 'f-head' }, 'What failed'), ...lines('f', view.failed)] : []),
    h(Heading, { as: 'h4' }, 'What was not checked'),
    ...lines('n', view.notChecked),
    ...(view.neverChecked?.length ? [h(Heading, { as: 'h4', key: 'never-head' }, 'Never checked by the code checks'), ...lines('never', view.neverChecked)] : []),
    h(SectionMessage, { appearance: 'information' }, h(Text, null, view.meaning)),
    // The model's advice is apart from the verdict and is not counted (src/review-advice.js).
    ...(view.advice ? [h(Heading, { as: 'h4', key: 'a-head' }, view.advice.heading), h(Text, { key: 'a-note' }, view.advice.note), ...lines('a', view.advice.lines)] : []),
    h(Text, null, `Verdict set by code (checker ${view.meta.checker ?? 'unknown'}). Agents explain it; only a person decides.`));
}

// A claim that was not checked (a transient GitHub failure, src/verify-claim.js) is a state of its
// own, not a verdict. When an older verdict exists, the panel says that the verdict below is from
// an earlier claim, so it is not read as the answer to the last claim. Nothing when there is none.
export function NotCheckedSection({ line, hasVerdict, ui }) {
  const { Heading, SectionMessage, Stack, Text } = ui;
  if (!line) return null;
  return h(SectionMessage, { appearance: 'warning' },
    h(Stack, { space: 'space.050' },
      h(Heading, { as: 'h4' }, 'Not checked'),
      h(Text, null, line),
      hasVerdict ? h(Text, { key: 'older' }, 'The verdict below is from an earlier claim.') : null));
}
