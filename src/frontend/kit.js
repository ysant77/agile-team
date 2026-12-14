// The layout pieces shared by the panel sections: a card, a section heading with an icon, a state
// mark and a key-value row. Written with React.createElement and built from the UI Kit components
// that the caller gives in `ui`, so the unit tests can read every text a person sees. A component the
// caller does not give is replaced by a stand-in: a container by ui.Stack, an icon by nothing.
// Styles are xcss objects made of design tokens only (spacing, radius, colours), so the screens follow
// the Jira light and dark theme. Presentation only.

import React from 'react';

const h = React.createElement;
const identity = (s) => s;

// An icon or a badge that the caller did not give renders nothing in a test.
function Nothing() { return null; }

// The components a section uses, with stand-ins for those the caller did not give.
export function kit(ui) {
  const container = ui.Stack;
  return {
    ...ui,
    Box: ui.Box ?? container,
    Tabs: ui.Tabs ?? container,
    TabList: ui.TabList ?? container,
    Tab: ui.Tab ?? container,
    TabPanel: ui.TabPanel ?? container,
    Tooltip: ui.Tooltip ?? container,
    Icon: ui.Icon ?? Nothing,
    Spinner: ui.Spinner ?? Nothing,
    Badge: ui.Badge ?? ui.Text,
    Code: ui.Code ?? ui.Text,
    xcss: ui.xcss ?? identity,
  };
}

// Token styles (xcss). One radius, one border and one padding scale for every card.
export function styles(xcss = identity) {
  return {
    card: xcss({ borderColor: 'color.border', borderStyle: 'solid', borderWidth: 'border.width', borderRadius: 'radius.medium', padding: 'space.200', backgroundColor: 'elevation.surface.raised' }),
    sunken: xcss({ borderRadius: 'radius.medium', padding: 'space.150', backgroundColor: 'elevation.surface.sunken' }),
    accent: (tone) => xcss({ borderColor: tone.border, borderStyle: 'solid', borderWidth: 'border.width', borderLeftWidth: 'border.width.selected', borderRadius: 'radius.medium', padding: 'space.200', backgroundColor: 'elevation.surface.raised' }),
    banner: (tone) => xcss({ borderRadius: 'radius.medium', paddingBlock: 'space.150', paddingInline: 'space.200', backgroundColor: tone.background }),
    stat: xcss({ borderColor: 'color.border', borderStyle: 'solid', borderWidth: 'border.width', borderRadius: 'radius.medium', paddingBlock: 'space.100', paddingInline: 'space.150', minWidth: '128px', flexGrow: '1', backgroundColor: 'elevation.surface' }),
    row: xcss({ paddingBlock: 'space.050' }),
    full: xcss({ paddingBlock: 'space.050', width: '100%' }),
    divider: xcss({ borderTopColor: 'color.border', borderTopStyle: 'solid', borderTopWidth: 'border.width', paddingBlockStart: 'space.150' }),
    mark: xcss({ paddingBlockStart: 'space.025' }),
    grow: xcss({ flexGrow: '1', minWidth: '0' }),
    // A line beside its mark takes the free width and no more: a long unbroken name (a test name)
    // cannot widen the tab around it, so at a narrow panel width every line still wraps; the long
    // name scrolls inside its own line.
    line: xcss({ flexGrow: '1', minWidth: '0', width: '0', overflowX: 'auto' }),
    factLabel: xcss({ width: '128px' }),
    // The body of a tab: a tab panel lays out its child in a row, so the body grows to the panel's
    // width and may be narrower than its longest word.
    tabBody: xcss({ paddingBlock: 'space.050', flexGrow: '1', minWidth: '0' }),
  };
}

// A section heading: an icon and an h3 with the heading text.
export function SectionHeading({ ui, glyph, children }) {
  const k = kit(ui);
  return h(k.Inline, { space: 'space.100', alignBlock: 'center' },
    h(k.Icon, { glyph, label: '', color: 'color.icon.subtle' }),
    h(k.Heading, { as: 'h3', size: 'small' }, children));
}

// A card around one section of the panel.
export function Card({ ui, children, tone = null }) {
  const k = kit(ui);
  const s = styles(k.xcss);
  return h(k.Box, { xcss: tone ? s.accent(tone) : s.card }, h(k.Stack, { space: 'space.150' }, ...[].concat(children)));
}

// One line with its state mark in front. The child is the element of the line (a Text, or the stack
// of a line that names a person). The icon is decoration; the line keeps its own text.
export function MarkedLine({ ui, mark, children }) {
  const k = kit(ui);
  const s = styles(k.xcss);
  return h(k.Inline, { space: 'space.100', alignBlock: 'start' },
    h(k.Box, { xcss: s.mark }, h(k.Icon, { glyph: mark.glyph, label: mark.label, color: mark.color, size: 'small' })),
    h(k.Box, { xcss: s.line }, children));
}

// A section of the panel in a card: a heading with an icon and, when `onToggle` is given, a
// Show/Hide button. A closed section shows its one-line summary only.
export function Section({ ui, glyph, title, open = true, onToggle = null, summary = null, tone = null, children }) {
  const k = kit(ui);
  return h(Card, { ui, tone },
    h(k.Inline, { key: 'head', spread: 'space-between', alignBlock: 'center' },
      h(SectionHeading, { ui, glyph }, title),
      onToggle ? h(k.Button, { appearance: 'subtle', onClick: onToggle }, open ? 'Hide' : 'Show') : null),
    ...(open ? [].concat(children ?? []) : summary ? [h(k.Text, { key: 'summary', size: 'small', color: 'color.text.subtle' }, summary)] : []));
}

// A key and its value on one row. The keys sit in one column of a fixed width and every value is
// shown as code, so the rows have one height and the values line up.
export function FactRow({ ui, label, value }) {
  const k = kit(ui);
  const s = styles(k.xcss);
  return h(k.Inline, { space: 'space.100', alignBlock: 'center', shouldWrap: true },
    h(k.Box, { xcss: s.factLabel }, h(k.Text, { size: 'small', color: 'color.text.subtle' }, label)),
    h(k.Code, null, value));
}

// A tool that is seldom used, as one compact row: an icon, the title, a one-line summary and a
// Show/Hide button; open, the row shows its body under the title. Rows of a group sit in one card
// (ToolGroup), apart from the verdict and its history.
export function ToolRow({ ui, glyph, title, open = false, onToggle, summary = null, children }) {
  const k = kit(ui);
  const s = styles(k.xcss);
  return h(k.Stack, { space: 'space.150' },
    h(k.Inline, { key: 'head', space: 'space.100', alignBlock: 'start' },
      h(k.Box, { xcss: s.mark }, h(k.Icon, { glyph, label: '', color: 'color.icon.subtle', size: 'small' })),
      h(k.Box, { xcss: s.grow },
        h(k.Stack, { space: 'space.025' },
          h(k.Text, { weight: 'medium' }, title),
          ...(summary && !open ? [h(k.Text, { key: 'summary', size: 'small', color: 'color.text.subtle' }, summary)] : []))),
      h(k.Button, { appearance: 'subtle', onClick: onToggle }, open ? 'Hide' : 'Show')),
    ...(open ? [].concat(children ?? []) : []));
}

// The card of the seldom-used tools: one row each, under a thin rule.
export function ToolGroup({ ui, title, children }) {
  const k = kit(ui);
  const s = styles(k.xcss);
  const rows = [].concat(children ?? []).filter(Boolean);
  return h(Card, { ui },
    h(k.Heading, { key: 'title', as: 'h4', size: 'xsmall' }, title),
    ...rows.map((row, i) => h(k.Box, { key: row.key ?? i, xcss: s.divider }, row)));
}
