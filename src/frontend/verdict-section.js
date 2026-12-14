// The verdict section of the issue panel (src/verdict-view.js gives the view model). Written with
// React.createElement, not JSX, and given the UI Kit components as an argument, so a unit test
// can build the element tree and read every text a person sees (test/panel-render.test.js).
//
// Layout (13 Dec): the verdict first, in a card in the colour of its verdict (the lozenge, the claim
// line, the headline and "Why"); then what a person must do; then what was checked, as counts and
// as one line per check with its state mark, in tabs (checks, evidence levels, limits); then the
// evidence card (pull request, commits, evidence record, checker, named tests and the scope). Every
// text is the text of the view model as before; only the layout and the marks are new.

import React from 'react';
import { personDisplay } from './person-line.js';
import { evidenceFacts, levelSteps, markOf, namedTests, verdictStyle } from './display.js';
import { FactRow, MarkedLine, kit, styles } from './kit.js';

// The name of a code check at the start of a line, as the checker writes it (a lower-case word with
// underscores), and the rest of the line from the colon on.
export const CHECK_NAME = /^([a-z][a-z0-9_]*)(: [\s\S]+)$/;

const h = React.createElement;

// `heading` is "Verdict" for the work item's own verdict; the sample section (sample-section.js)
// gives its own heading, so a recorded sample is never titled as this work item's verdict.
// `action` (optional) is an element shown at the right of the heading, for example the panel's
// Refresh button.
export function VerdictSection({ view, ui, heading = 'Verdict', action = null }) {
  const k = kit(ui);
  const { Box, Code, Heading, Icon, Inline, Lozenge, SectionMessage, Stack, Tab, TabList, TabPanel, Tabs, Text } = k;
  const s = styles(k.xcss);
  if (!view) {
    return h(Stack, { space: 'space.100' },
      h(Heading, { as: 'h3' }, 'Verdict'),
      h(Text, null, 'No verdict yet. To get one: write the ACs under "Edit the acceptance criteria" and press "Save and record"; a person who is not the claimant links the pull request under "Linked pull request"; then the claimant comments "claim: done".'));
  }
  const tone = verdictStyle(view.state);
  const at = (view.meta.at ?? '').slice(0, 16).replace('T', ' ');
  // A reason that names a person shows the check line on one full-width line, and under it the
  // role with the person's name and picture, when the UI Kit User component is given
  // (src/frontend/person-line.js). The stored line keeps the account id.
  // A line that starts with the name of a check ("merged_clean: merge 18f8647 clean") shows the
  // name as a small code tag, and right after it, as text, the rest of the line from the colon on.
  // The two parts joined in order are the line, character for character. The row does not wrap: a
  // long rest wraps beside the tag, so no line starts with the bare colon. The rest sits in a box
  // of no basis width that takes the free width (the marked-line style), so the tag keeps its width.
  const tagged = (text) => {
    const m = CHECK_NAME.exec(text);
    if (!m) return h(Text, null, text);
    return h(Inline, { alignBlock: 'baseline' }, h(Code, null, m[1]), h(Box, { xcss: s.line }, h(Text, null, m[2])));
  };
  const lineBody = (line) => {
    const p = ui.User ? personDisplay(line) : null;
    if (!p) return tagged(line);
    return h(Stack, { space: 'space.050' },
      tagged(p.text),
      h(Inline, { space: 'space.100', alignBlock: 'center', shouldWrap: true }, h(Text, null, p.role), h(ui.User, { accountId: p.accountId })));
  };
  const lines = (prefix, list, mark) => list.map((line) => h(MarkedLine, { key: `${prefix}-${line}`, ui, mark }, lineBody(line)));
  const group = (key, title, body) => h(Stack, { key, space: 'space.075' }, h(Heading, { as: 'h4', size: 'xsmall' }, title), ...body);
  const facts = evidenceFacts(view);
  const tests = namedTests(view);
  const tabsId = heading === 'Verdict' ? 'verdict-tabs' : `sample-tabs-${heading.length}`;
  const stat = (key, n, label, mark) => h(Box, { key, xcss: s.stat },
    h(Inline, { space: 'space.075', alignBlock: 'center' },
      h(Icon, { glyph: mark.glyph, label: '', color: n > 0 ? mark.color : 'color.icon.disabled', size: 'small' }),
      h(Text, { weight: 'bold', size: 'large' }, String(n))),
    h(Text, { size: 'small', color: 'color.text.subtle' }, label));

  return h(Stack, { space: 'space.200' },
    action ? h(Inline, { spread: 'space-between', alignBlock: 'center' }, h(Heading, { as: 'h3' }, heading), action) : h(Heading, { as: 'h3' }, heading),
    // 1. The verdict, in the colour of its verdict.
    h(Box, { xcss: s.banner(tone) },
      h(Stack, { space: 'space.100' },
        h(Inline, { space: 'space.100', alignBlock: 'center', shouldWrap: true },
          h(Icon, { glyph: tone.icon, label: view.label, color: tone.iconColor }),
          h(Lozenge, { appearance: view.tone, isBold: true }, view.label),
          h(Text, { size: 'small', color: 'color.text.subtle' }, `${view.meta.claim ?? 'claim'} · head ${view.meta.head ?? 'unknown'} · ${at}`)),
        h(Text, { weight: 'bold', size: 'large' }, view.headline),
        h(Text, null, `Why: ${view.why}`))),
    // 2. Design change of 30 Nov: what a person must do comes directly after the reason, so it is
    // visible without a scroll.
    h(Box, { xcss: s.card },
      h(Stack, { space: 'space.075' },
        h(Inline, { space: 'space.100', alignBlock: 'center' },
          h(Icon, { glyph: 'person', label: '', color: 'color.icon.information' }),
          h(Heading, { as: 'h4', size: 'xsmall' }, 'Human decision')),
        h(Text, null, view.human))),
    // 3. What was checked: the counts, then each check with its state mark.
    ...(view.kinds ? [h(Stack, { key: 'kinds', space: 'space.100' },
      h(Inline, { space: 'space.100', shouldWrap: true },
        stat('v', view.kinds.verified, 'verified', markOf('proved')),
        stat('c', view.kinds.contradicted, 'contradicted', markOf('failed')),
        stat('u', view.kinds.unknown, 'unknown', markOf('not proved'))),
      h(Text, { size: 'small', color: 'color.text.subtle' }, `Checks: ${view.kinds.verified} verified, ${view.kinds.contradicted} contradicted, ${view.kinds.unknown} unknown.`))] : []),
    h(Tabs, { id: tabsId },
      h(TabList, null, h(Tab, null, 'Checks'), h(Tab, null, 'Evidence levels'), h(Tab, null, 'Limits')),
      h(TabPanel, null, h(Box, { xcss: s.tabBody }, h(Stack, { space: 'space.200' },
        group('proved', 'What was proved', view.proved.length === 0 ? [h(Text, { key: 'p-none' }, 'Nothing was proved.')] : lines('p', view.proved, markOf('proved'))),
        ...(view.failed.length > 0 ? [group('failed', 'What failed', lines('f', view.failed, markOf('failed')))] : []),
        group('not', 'What was not checked', lines('n', view.notChecked, markOf('not checked')))))),
      h(TabPanel, null, h(Box, { xcss: s.tabBody }, h(Stack, { space: 'space.100' },
        ...levelSteps(view).map((step) => h(MarkedLine, { key: `l-${step.key}`, ui, mark: step.mark }, h(Text, null, step.text)))))),
      h(TabPanel, null, h(Box, { xcss: s.tabBody }, h(Stack, { space: 'space.100' },
        ...(view.neverChecked?.length ? [group('never', 'Never checked by the code checks', lines('never', view.neverChecked, markOf('not checked')))] : []),
        h(SectionMessage, { appearance: 'information' }, h(Text, null, view.meaning)))))),
    // 4. The evidence the verdict rests on.
    h(Box, { xcss: s.sunken },
      h(Stack, { space: 'space.100' },
        h(Inline, { space: 'space.100', alignBlock: 'center' },
          h(Icon, { glyph: 'link', label: '', color: 'color.icon.subtle' }),
          h(Heading, { as: 'h4', size: 'xsmall' }, 'Evidence')),
        ...facts.map((f) => h(FactRow, { key: f.key, ui, label: f.label, value: f.value })),
        ...(tests.length ? [h(FactRow, { key: 'tests', ui, label: tests.length === 1 ? 'Named test' : 'Named tests', value: tests.join(', ') })] : []),
        ...(view.scope ? [h(Box, { key: 'scope', xcss: s.divider }, h(Text, { size: 'small', color: 'color.text.subtle' }, `Evidence scope: ${view.scope}`))] : []))),
    // The model's advice is apart from the verdict and is not counted (src/review-advice.js).
    ...(view.advice ? [h(Box, { key: 'advice', xcss: s.accent({ border: 'color.border.discovery' }) },
      h(Stack, { space: 'space.075' },
        h(Heading, { as: 'h4', size: 'xsmall' }, view.advice.heading),
        h(Text, { size: 'small', color: 'color.text.subtle' }, view.advice.note),
        ...view.advice.lines.map((line) => h(Box, { key: `a-${line}` }, lineBody(line)))))] : []),
    h(Text, { size: 'small', color: 'color.text.subtlest' }, `Verdict set by code (checker ${view.meta.checker ?? 'unknown'}). Agents explain it; only a person decides.`));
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
