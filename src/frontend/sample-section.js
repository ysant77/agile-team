// The "load a sample case" part of the issue panel (owner decision, 30 Nov 2026). A person with
// one account cannot get a Supported or Contradicted verdict, because the ACs and the pull request
// link count only from a person who is not the claimant. This section shows recorded results of a
// real run on the demo cases (src/frontend/sample-cases.js, made by scripts/sample-cases.mjs).
//
// Display only: this module imports no Forge bridge or API and calls nothing. Showing a sample
// writes nothing to the work item, posts no comment and records no audit event. It is a separate
// section; the work item's own verdict is never hidden or replaced. One click closes it.
// Written with React.createElement and given the UI Kit components as an argument, so a unit test
// can read every text a person sees (test/panel-sample.test.js).

import React from 'react';
import { SAMPLE_CASES } from './sample-cases.js';
import { VerdictSection } from './verdict-section.js';
import { kit } from './kit.js';

const h = React.createElement;

export const SAMPLE_HEADING = 'Sample results (recorded)';
export const SAMPLE_INTRO = 'No second account yet? See a recorded result of a real run on the demo cases. '
  + 'A sample is not a verdict on this work item, and showing it writes nothing to this work item.';
export const SAMPLE_CLOSE = 'Close the sample';

export const sampleButton = (s) => `Show sample: ${s.view.label} (case ${s.id})`;

export function sampleBanner(s) {
  return `Sample: a recorded result of a real run on the demo cases (case ${s.id}, pull request ${s.pr} of ${s.repo}, `
    + `recorded on ${s.recordedOn}). It is not a verdict on this work item. Showing it wrote nothing to this work item: `
    + 'no comment, no verdict and no audit event.';
}

export const sampleEnd = (s) => `End of the sample of case ${s.id}. It is not a verdict on this work item.`;

export function SampleSection({ sampleId, onShow, onClose, ui, samples = SAMPLE_CASES }) {
  const { Button, Heading, Icon, Inline, SectionMessage, Stack, Text } = kit(ui);
  const open = samples.find((s) => s.id === sampleId) ?? null;
  const title = h(Inline, { space: 'space.100', alignBlock: 'center' },
    h(Icon, { glyph: 'eye-open', label: '', color: 'color.icon.discovery' }),
    h(Heading, { as: 'h3', size: 'small' }, SAMPLE_HEADING));
  if (!open) {
    return h(Stack, { space: 'space.100' },
      title,
      h(Text, { size: 'small', color: 'color.text.subtle' }, SAMPLE_INTRO),
      h(Inline, { space: 'space.100', shouldWrap: true },
        ...samples.map((s) => h(Button, { key: s.id, onClick: () => onShow(s.id) }, sampleButton(s)))));
  }
  const close = (key) => h(Inline, { key }, h(Button, { appearance: 'primary', onClick: onClose }, SAMPLE_CLOSE));
  return h(Stack, { space: 'space.150' },
    title,
    h(SectionMessage, { appearance: 'warning' }, h(Text, null, sampleBanner(open))),
    close('close-top'),
    h(VerdictSection, { view: open.view, ui, heading: `Sample result of case ${open.id} (recorded, not this work item)` }),
    h(SectionMessage, { appearance: 'warning' }, h(Text, null, sampleEnd(open))),
    close('close-end'));
}
