import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Button, DynamicTable, Heading, Icon, Inline, Lozenge, SectionMessage, Spinner, Stack, Tab, TabList, TabPanel, Tabs, Text, xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { monitorOverview, resultLabel, shortTime, verdictStyle } from './display.js';
import { Card, kit, styles } from './kit.js';

// The monitor page (src/monitor.js gives the data). Layout of 13 Dec: the counts per verdict, the
// audit chain, then the recent claims, the work items, the human decisions and the assignment in
// tabs. Jira shows the page title above the page. Presentation only: the data and every text from src/monitor.js stay as they are.
const LOOK = { Box, Button, Heading, Icon, Inline, Lozenge, SectionMessage, Spinner, Stack, Text, xcss };
const ORDER = ['supported', 'contradicted', 'cannot_verify'];

function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const load = () => {
    setLoading(true);
    return invoke('getMonitor').then((d) => { setData(d); setError(null); })
      .catch((e) => setError(String(e?.message ?? e)))
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    load();
  }, []);

  const K = kit(LOOK);
  const s = styles(xcss);

  if (error && !data) {
    return (
      <SectionMessage appearance="error" title="The monitor could not load">
        <Text>{error}</Text>
        <Inline><Button onClick={load}>Try again</Button></Inline>
      </SectionMessage>
    );
  }
  if (!data) {
    return (
      <Inline space="space.100" alignBlock="center">
        <K.Spinner size="medium" label="Loading" />
        <Text color="color.text.subtle">Loading the audit chain and the verdicts…</Text>
      </Inline>
    );
  }

  const o = monitorOverview(data.tickets);
  const tile = (key, label, value, style) => (
    <Box key={key} xcss={s.stat}>
      <Stack space="space.050">
        <Inline space="space.075" alignBlock="center">
          {style ? <Icon glyph={style.icon} label="" color={style.iconColor} size="small" /> : <Icon glyph="board" label="" color="color.icon.subtle" size="small" />}
          <Text size="small" color="color.text.subtle">{label}</Text>
        </Inline>
        <Heading as="h3" size="large">{String(value)}</Heading>
      </Stack>
    </Box>
  );

  const claimRows = o.claims.map((c) => ({
    key: `${c.issueKey}-${c.seq}`,
    cells: [
      { key: c.issueKey, content: <Text weight="medium">{c.issueKey}</Text> },
      { key: c.type ?? '', content: c.type ?? '-' },
      { key: c.result, content: <Lozenge appearance={verdictStyle(c.result).lozenge} isBold>{resultLabel(c.result)}</Lozenge> },
      { key: c.seq, content: String(c.seq) },
      { key: c.at ?? '', content: <Text size="small" color="color.text.subtle">{c.at ? `${shortTime(c.at)} UTC` : '-'}</Text> },
    ],
  }));

  return (
    <Stack space="space.300">
      <Inline spread="space-between" alignBlock="center">
        <Text size="small" color="color.text.subtle">{`Read at ${data.readAt.slice(0, 19).replace('T', ' ')} UTC.`}</Text>
        <Button onClick={load} isDisabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</Button>
      </Inline>

      <Stack space="space.100">
        <Text size="small" color="color.text.subtle">Work items by their newest verdict</Text>
        <Inline space="space.150" shouldWrap>
          {tile('items', 'Work items with claims', o.workItems, null)}
          {ORDER.map((r) => tile(r, resultLabel(r), o.latest[r], verdictStyle(r)))}
        </Inline>
      </Stack>

      <Card ui={LOOK}>
        <Inline space="space.100" alignBlock="center">
          <Icon glyph={data.chain.ok ? 'check-circle' : 'cross-circle'} label="" color={data.chain.ok ? 'color.icon.success' : 'color.icon.danger'} />
          <Heading as="h3" size="small">Audit chain</Heading>
        </Inline>
        {data.chain.ok ? (
          <Text>Chain verified to seq {data.chain.headSeq ?? '-'} ({data.chain.length} events). Head hash {String(data.chain.head).slice(0, 16)}.</Text>
        ) : (
          <SectionMessage appearance="error">
            <Text>Chain check failed at seq {data.chain.at}: {data.chain.reason}.</Text>
          </SectionMessage>
        )}
        {data.truncated && <Text size="small" color="color.text.subtle">The page read only the first 2000 events.</Text>}
      </Card>

      <Tabs id="monitor-tabs">
        <TabList>
          <Tab>{`Recent claims (${o.claimCount})`}</Tab>
          <Tab>{`Work items (${o.workItems})`}</Tab>
          <Tab>{`Human decisions (${data.decisions.length})`}</Tab>
          <Tab>Assignment</Tab>
        </TabList>
        <TabPanel>
          <Box xcss={s.full}>
            <DynamicTable
              head={{ cells: [
                { key: 'k', content: 'Work item', isSortable: true }, { key: 't', content: 'Claim', isSortable: true },
                { key: 'r', content: 'Verdict', isSortable: true }, { key: 's', content: 'Audit seq', isSortable: true },
                { key: 'a', content: 'Time', isSortable: true },
              ] }}
              rows={claimRows}
              rowsPerPage={10}
              defaultSortKey="s"
              defaultSortOrder="DESC"
              emptyView="No verdicts yet."
            />
          </Box>
        </TabPanel>
        <TabPanel>
          <Box xcss={s.full}>
            <DynamicTable
              head={{ cells: [
                { key: 'k', content: 'Ticket', isSortable: true }, { key: 'o', content: 'Scripted or live' }, { key: 't', content: 'Twin' },
                { key: 's', content: 'Skill' }, { key: 'c', content: 'Claims, in order' }, { key: 'r', content: 'Reward' },
              ] }}
              rows={data.tickets.map((t) => ({
                key: t.issueKey,
                cells: [
                  { key: t.issueKey, content: <Text weight="medium">{t.issueKey}</Text> },
                  { key: 'o', content: t.origin ?? 'unknown' },
                  { key: 't', content: t.twin ?? '-' },
                  { key: 's', content: t.skill ?? 'general' },
                  { key: 'c', content: (
                    <Inline space="space.050" shouldWrap>
                      {t.claims.map((c) => (
                        <Lozenge key={c.seq} appearance={verdictStyle(c.result).lozenge}>{`${c.type}: ${c.result.replace('_', ' ')} (seq ${c.seq})`}</Lozenge>
                      ))}
                    </Inline>
                  ) },
                  { key: 'r', content: t.reward === null ? 'open' : String(t.reward) },
                ],
              }))}
              rowsPerPage={10}
              emptyView="No verdicts yet."
            />
          </Box>
        </TabPanel>
        <TabPanel>
          <Box xcss={s.full}>
            <Stack space="space.150">
              <DynamicTable
                head={{ cells: [
                  { key: 'k', content: 'Ticket' }, { key: 'd', content: 'Decision' }, { key: 'b', content: 'By (account id)' },
                  { key: 'c', content: 'Code decision' }, { key: 'o', content: 'Opinion' }, { key: 'a', content: 'PR author check' },
                  { key: 's', content: 'Audit seq' },
                ] }}
                rows={data.decisions.map((d) => ({
                  key: String(d.seq),
                  cells: [
                    { key: 'k', content: d.issueKey },
                    { key: 'd', content: `${d.side}${d.overridesFailedGate ? ' (failed a gate)' : ''}` },
                    { key: 'b', content: d.by ?? 'unknown' },
                    { key: 'c', content: d.agreesWithCode === null ? 'none' : d.agreesWithCode ? 'agrees' : 'overridden' },
                    { key: 'o', content: d.agreesWithOpinion === null ? 'none' : d.agreesWithOpinion ? 'agrees' : 'differs' },
                    { key: 'a', content: d.authorCheck === 'passed' ? 'not a PR author' : 'not compared (no account link)' },
                    { key: 's', content: String(d.seq) },
                  ],
                }))}
                emptyView="No human decisions yet."
              />
              <Text size="small" color="color.text.subtle">The claimant of the latest claim cannot record a decision. A PR author is refused only when GITHUB_ACCOUNTS links the decider; otherwise the table says "not compared". The table shows the author's account id.</Text>
            </Stack>
          </Box>
        </TabPanel>
        <TabPanel>
          <Box xcss={s.full}>
            <Stack space="space.150">
              <Text>{`Recorded outcomes: ${data.outcomes}. Reward r = 0.4 x on_time + 0.6 x quality; decay 0.95; Beta(1, 1) prior.`}</Text>
              <DynamicTable
                head={{ cells: [
                  { key: 's', content: 'Skill' }, { key: 't', content: 'Twin' }, { key: 'm', content: 'Posterior mean' },
                  { key: 'a', content: 'alpha / beta' }, { key: 'n', content: 'Outcomes' },
                ] }}
                rows={data.posteriors.map((p) => ({
                  key: `${p.twin}|${p.skill}`,
                  cells: [
                    { key: 's', content: p.skill }, { key: 't', content: p.twin }, { key: 'm', content: String(p.mean) },
                    { key: 'a', content: `${p.alpha} / ${p.beta}` }, { key: 'n', content: String(p.outcomes) },
                  ],
                }))}
                emptyView="No closed tickets with a twin yet."
              />
            </Stack>
          </Box>
        </TabPanel>
      </Tabs>

      <Box xcss={s.sunken}>
        <Stack space="space.075">
          <Inline space="space.075" alignBlock="center">
            <Icon glyph="info" label="" color="color.icon.subtle" size="small" />
            <Heading as="h4" size="xsmall">About this page</Heading>
          </Inline>
          {data.notes.map((n) => <Text key={n} size="small" color="color.text.subtle">{n}</Text>)}
        </Stack>
      </Box>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
