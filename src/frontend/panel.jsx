import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Badge, Box, Button, Code, DynamicTable, Heading, Icon, Inline, Lozenge, SectionMessage, Spinner, Stack, Tab, TabList, TabPanel, Tabs,
  Text, TextArea, Textfield, User, xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { NotCheckedSection, VerdictSection } from './verdict-section.js';
import { SignOffSection } from './sign-off-section.js';
import { FindingSection } from './finding-section.js';
import { DraftSection } from './draft-section.js';
import { SampleSection } from './sample-section.js';
import { ActionMessage, NO_CLAIMS_TEXT, SetupSection, panelSections } from './setup-section.js';
import { acEditorText } from '../ticket-spec.js';
import { Card, Section, ToolGroup, ToolRow, kit, styles } from './kit.js';
import { historyRows } from './display.js';

// The UI Kit components and xcss that the sections lay out with (src/frontend/kit.js).
const LOOK = { Badge, Box, Button, Code, Heading, Icon, Inline, Lozenge, SectionMessage, Spinner, Stack, Tab, TabList, TabPanel, Tabs, Text, xcss };
// The history list shows this many verdicts until "Show all" is pressed.
const HISTORY_SHORT = 3;
// The seldom-used tools, shown as compact rows in one card after the verdict, its history and the sign-off.
const TOOLS = ['reviews', 'approval', 'oldTest', 'finding'];

function App() {
  const [data, setData] = useState(null);
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState(null);
  const [adoptReason, setAdoptReason] = useState('');
  const [testName, setTestName] = useState('');
  const [testReason, setTestReason] = useState('');
  const [signReason, setSignReason] = useState('');
  const [signError, setSignError] = useState(null);
  const [acText, setAcText] = useState(null);
  const [prRef, setPrRef] = useState('');
  const [prReason, setPrReason] = useState('');
  const [findingRef, setFindingRef] = useState('');
  const [finding, setFinding] = useState(null);
  const [findingError, setFindingError] = useState(null);

  // The recorded sample that is open, or null (src/frontend/sample-section.js). Display only:
  // opening or closing a sample sets this state and nothing else; it calls no resolver.
  const [sampleId, setSampleId] = useState(null);

  const [drafts, setDrafts] = useState([]);
  const [draftError, setDraftError] = useState(null);

  // Which collapsible sections are open (presentation only); a key that is not set takes its default.
  const [open, setOpen] = useState({});
  const [loadError, setLoadError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = () => invoke('getPanel').then((d) => { setData(d); setLoadError(null); })
    .catch((e) => setLoadError(String(e?.message ?? e ?? 'unknown error')));
  // Reads the panel again (the same resolver as the first load), for example after a claim.
  const refresh = () => { setRefreshing(true); return Promise.all([load(), loadDrafts()]).finally(() => setRefreshing(false)); };
  const loadDrafts = () => invoke('getTicketDrafts').then((r) => setDrafts(r?.drafts ?? []));
  useEffect(() => {
    load();
    loadDrafts();
  }, []);

  const K = kit(LOOK);
  const LOOKS = styles(K.xcss);
  if (!data && loadError) {
    return (
      <SectionMessage appearance="error" title="The panel could not load">
        <Text>{loadError}</Text>
        <Inline><Button onClick={load}>Try again</Button></Inline>
      </SectionMessage>
    );
  }
  if (!data) {
    return (
      <Inline space="space.100" alignBlock="center">
        <K.Spinner size="small" label="Loading" />
        <Text color="color.text.subtle">Loading the verdict and the checks…</Text>
      </Inline>
    );
  }
  const isOpen = (k, dflt) => (k in open ? open[k] : dflt);
  const toggle = (k, dflt) => () => setOpen({ ...open, [k]: !isOpen(k, dflt) });

  // A stored ticket draft is created or rejected only by the person who drafted it.
  const createDraft = async (draftId) => {
    const result = await invoke('confirmTicketDraft', { draftId });
    setDraftError(result.ok ? null : result.error);
    if (result.ok) setMessage({ source: 'draft', appearance: 'success', text: `${result.duplicate ? 'Already created' : 'Created'}: ${result.key}.` });
    loadDrafts();
  };
  const rejectDraftNow = async (draftId) => {
    const result = await invoke('rejectTicketDraft', { draftId });
    setDraftError(result.ok ? null : result.error);
    loadDrafts();
  };
  const acs = data.spec?.acceptanceCriteria ?? [];

  const adopt = async (prNumber, testName) => {
    const result = await invoke('adoptCheck', { prNumber, testName, reason: adoptReason, specHash: data.specHash });
    setMessage(result.ok ? { source: 'adopt', appearance: 'success', text: `Check adopted. Audit seq ${result.auditSeq}. Comment the claim again to verify.` } : { source: 'adopt', appearance: 'error', text: result.error });
    if (result.ok) load();
  };

  const approve = async () => {
    const result = await invoke('approve', { reason });
    setMessage(result.ok ? { source: 'approval', appearance: 'success', text: `Approved. Audit seq ${result.auditSeq}.` } : { source: 'approval', appearance: 'error', text: result.error });
    if (result.ok) load();
  };

  // A person other than the claimant approves the removal or change of one old test. Only this
  // action counts for the verifier, not a list in the issue property.
  const approveTest = async (kind) => {
    const result = await invoke('approveTest', { kind, test: testName, reason: testReason });
    setMessage(result.ok ? { source: 'oldTest', appearance: 'success', text: `Test ${kind} approved. Audit seq ${result.auditSeq}. Comment the claim again to verify.` } : { source: 'oldTest', appearance: 'error', text: result.error });
    if (result.ok) { setTestName(''); setTestReason(''); }
  };

  // A person other than the claimant signs off the merged commit of the latest done claim. The
  // commit comes from that verdict; a refusal is shown in the section.
  const signOff = async () => {
    const result = await invoke('signOff', { reason: signReason });
    setSignError(result.ok ? null : result.error);
    setMessage(result.ok ? { source: 'signoff', appearance: 'success', text: `Signed off. Audit seq ${result.auditSeq}. Comment the claim again to verify.` } : null);
    if (result.ok) { setSignReason(''); load(); }
  };

  // A stored discovery finding, by its id (src/finding-view.js). Read only.
  const showFinding = async () => {
    const result = await invoke('getFinding', { findingId: findingRef });
    setFinding(result.ok ? result.view : null);
    setFindingError(result.ok ? null : result.error);
  };

  // Fresh-site path: a person types the AC lines and saves them; the app writes them and records
  // them with an audit event (src/ac-editor.js).
  const saveAcs = async () => {
    const result = await invoke('saveAcs', { text: acText ?? acEditorText(acs), specHash: data.specHash });
    setMessage(result.ok ? { source: 'acs', appearance: 'success', text: `${result.count} AC(s) saved and recorded. Audit seq ${result.acsAuditSeq}.` } : { source: 'acs', appearance: 'error', text: result.error });
    if (result.ok) { setAcText(null); load(); }
  };

  // Fresh-site path: a person links the work item's PR; a claim counts the link only when the
  // claimant did not make it (src/pr-link.js).
  const linkPr = async () => {
    const result = await invoke('linkPr', { pr: prRef, reason: prReason });
    setMessage(result.ok ? { source: 'pr', appearance: 'success', text: `PR #${result.prNumber} linked. Audit seq ${result.auditSeq}.` } : { source: 'pr', appearance: 'error', text: result.error });
    if (result.ok) { setPrRef(''); setPrReason(''); load(); }
  };

  const recordAcs = async () => {
    const result = await invoke('recordAcs', {});
    setMessage(result.ok ? { source: 'approval', appearance: 'success', text: `ACs recorded. Audit seq ${result.auditSeq}.` } : { source: 'approval', appearance: 'error', text: result.error });
  };

  const view = data.view;
  const msg = (source) => <ActionMessage message={message} source={source} ui={{ SectionMessage, Text }} />;
  // Review of 30 Nov: with no verdict the setup steps come first; each action message is shown
  // beside its button (src/frontend/setup-section.js).
  const refreshButton = <Button appearance="subtle" onClick={refresh} isDisabled={refreshing}>{refreshing ? 'Refreshing…' : 'Refresh'}</Button>;
  const history = historyRows(data.verdicts);
  const allHistory = isOpen('history', false);
  const reviews = data.reviews ?? [];
  const signoffOpen = Boolean(data.signoff?.needed && !(data.signoff?.signed?.current));
  const sections = {
    notChecked: <NotCheckedSection key="notChecked" line={data.notChecked} hasVerdict={Boolean(view)} ui={{ Heading, SectionMessage, Stack, Text }} />,
    verdict: <VerdictSection key="verdict" view={view} ui={{ ...LOOK, User }} action={refreshButton} />,
    setup: (
      <Section key="setup" ui={LOOK} glyph="list-checklist" title="Set up a claim" open={isOpen('setup', !view)} onToggle={view ? toggle('setup', !view) : null}
        summary={`${acs.length} AC(s) on this work item. ${data.prLink ? `PR #${data.prLink.prNumber} linked.` : 'No linked PR.'}`}>
        <SetupSection acs={acs} acText={acText} onAcText={setAcText} onSave={saveAcs} prLink={data.prLink}
          prRef={prRef} prReason={prReason} onPrRef={setPrRef} onPrReason={setPrReason} onLink={linkPr} message={message}
          ui={{ ...LOOK, DynamicTable, TextArea, Textfield, User }} />
      </Section>
    ),
    sample: (
      <Card key="sample" ui={LOOK} tone={sampleId ? { border: 'color.border.discovery' } : null}>
        <SampleSection sampleId={sampleId} onShow={setSampleId} onClose={() => setSampleId(null)}
          ui={{ Box, Button, Code, Heading, Icon, Inline, Lozenge, SectionMessage, Stack, Tab, TabList, TabPanel, Tabs, Text, xcss }} />
      </Card>
    ),
    signoff: data.signoff ? (
      <Card key="signoff" ui={LOOK} tone={signoffOpen ? { border: 'color.border.warning' } : null}>
        <SignOffSection panel={data.signoff} reason={signReason} onReason={setSignReason} onSignOff={signOff} error={signError}
          ui={{ ...LOOK, TextArea, User }} />
        {msg('signoff')}
      </Card>
    ) : null,
    verdicts: (
      <Section key="verdicts" ui={LOOK} glyph="clock" title="Verdicts">
        {history.length === 0 ? (
          <Text color="color.text.subtle">{NO_CLAIMS_TEXT}</Text>
        ) : (
          <Stack space="space.150">
            {history.slice(0, allHistory ? history.length : HISTORY_SHORT).map((v, i) => (
              <Box key={v.key} xcss={i ? LOOKS.divider : undefined}>
                <Stack space="space.075">
                  <Inline space="space.100" alignBlock="center" shouldWrap>
                    <Lozenge appearance={v.lozenge}>{v.label}</Lozenge>
                    <Text size="small" color="color.text.subtle">{v.meta}</Text>
                  </Inline>
                  <Text size="small">{v.reason}</Text>
                </Stack>
              </Box>
            ))}
            {history.length > HISTORY_SHORT && (
              <Inline><Button appearance="subtle" onClick={toggle('history', false)}>{allHistory ? 'Show fewer' : `Show all ${history.length}`}</Button></Inline>
            )}
          </Stack>
        )}
      </Section>
    ),
    drafts: drafts.length > 0 || draftError ? (
      <Card key="drafts" ui={LOOK}>
        <DraftSection drafts={drafts} onCreate={createDraft} onReject={rejectDraftNow} error={draftError}
          ui={{ Box, Button, Heading, Inline, SectionMessage, Stack, Text }} />
        {msg('draft')}
      </Card>
    ) : null,
    reviews: (
      <ToolRow key="reviews" ui={LOOK} glyph="comment" title="Reviews (not verified)" open={isOpen('reviews', reviews.length > 0)} onToggle={toggle('reviews', reviews.length > 0)}
        summary={reviews.length ? `${reviews.length} review(s).` : 'No reviews.'}>
        {reviews.length === 0 ? (
          <Text>No reviews. Ask the Agile Code Reviewer when a check cannot decide.</Text>
        ) : (
          <Stack space="space.150">
            {[...reviews].reverse().slice(0, 5).map((r) => (
              <Stack key={`${r.prNumber}-${r.at}`} space="space.050">
                <Inline space="space.100" alignBlock="center" shouldWrap>
                  <Lozenge appearance={r.outcome === 'review' ? 'new' : 'removed'}>{r.outcome === 'review' ? 'review, not verified' : 'no valid review'}</Lozenge>
                  <Text size="small" color="color.text.subtle">PR #{r.prNumber} · {r.at.slice(0, 16).replace('T', ' ')}</Text>
                </Inline>
                {(r.review?.findings ?? []).map((f) => <Text key={`${f.hunk}-${f.line}`}>{f.hunk} {f.file}:{f.line}: {f.text}</Text>)}
                {(r.review?.risks ?? []).map((x) => <Text key={x}>Risk: {x}</Text>)}
                {(r.review?.proposedChecks ?? []).map((c) => (
                  <Stack key={c.testName} space="space.050">
                    <Text>Proposed check for {c.ac}: {c.testName}. It must assert: {c.asserts}</Text>
                    {r.outcome === 'review' && <Inline><Button onClick={() => adopt(r.prNumber, c.testName)} isDisabled={adoptReason.trim().length < 5}>Adopt check</Button></Inline>}
                  </Stack>
                ))}
              </Stack>
            ))}
            <TextArea placeholder="Reason to adopt a proposed check (at least 5 characters)" value={adoptReason} onChange={(e) => setAdoptReason(e.target.value)} />
            {msg('adopt')}
          </Stack>
        )}
      </ToolRow>
    ),
    approval: (
      <ToolRow key="approval" ui={LOOK} glyph="check-circle-outline" title="Approval" open={isOpen('approval', false)} onToggle={toggle('approval', false)}
        summary={data.approval ? `Approved on ${data.approval.at.slice(0, 10)}.` : 'Not approved. A claim does not need it.'}>
        {data.approval ? (
          <Text>Approved on {data.approval.at.slice(0, 10)}: {data.approval.reason}</Text>
        ) : (
          <Stack space="space.100">
            <TextArea placeholder="Reason for approval (at least 5 characters)" value={reason} onChange={(e) => setReason(e.target.value)} />
            <Inline><Button appearance="primary" onClick={approve} isDisabled={reason.trim().length < 5}>Approve requirement</Button></Inline>
          </Stack>
        )}
        <Inline><Button onClick={recordAcs}>Record these ACs</Button></Inline>
        {msg('approval')}
      </ToolRow>
    ),
    oldTest: (
      <ToolRow key="oldTest" ui={LOOK} glyph="edit" title="Approve an old test change" open={isOpen('oldTest', false)} onToggle={toggle('oldTest', false)}
        summary="A person other than the claimant approves the removal or change of one old test.">
        <Text>A person other than the claimant approves the removal or change of one old test. The issue property does not count.</Text>
        <Textfield placeholder="Test name, for example test_transfer_errors" value={testName} onChange={(e) => setTestName(e.target.value)} />
        <TextArea placeholder="Reason (at least 5 characters)" value={testReason} onChange={(e) => setTestReason(e.target.value)} />
        <Inline space="space.100">
          <Button onClick={() => approveTest('removal')} isDisabled={!testName.trim() || testReason.trim().length < 5}>Approve removal</Button>
          <Button onClick={() => approveTest('change')} isDisabled={!testName.trim() || testReason.trim().length < 5}>Approve change</Button>
        </Inline>
        {msg('oldTest')}
      </ToolRow>
    ),
    finding: (
      <ToolRow key="finding" ui={LOOK} glyph="search" title="Discovery finding" open={isOpen('finding', Boolean(finding || findingError))} onToggle={toggle('finding', Boolean(finding || findingError))}
        summary="Show a stored finding by its id.">
        <FindingSection view={finding} findingRef={findingRef} onRef={setFindingRef} onShow={showFinding} error={findingError} bare
          ui={{ Button, Heading, Inline, SectionMessage, Stack, Text, Textfield }} />
      </ToolRow>
    ),
  };
  return (
    <Stack space="space.200">
      {!view && <Inline alignInline="end">{refreshButton}</Inline>}
      {panelSections(Boolean(view)).filter((k) => !TOOLS.includes(k)).map((k) => sections[k])}
      <ToolGroup ui={LOOK} title="More on this work item">
        {panelSections(Boolean(view)).filter((k) => TOOLS.includes(k)).map((k) => sections[k])}
      </ToolGroup>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
