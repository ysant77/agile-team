import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Button, DynamicTable, Heading, Inline, Lozenge, SectionMessage, Stack, Text, TextArea, Textfield, User,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { NotCheckedSection, VerdictSection } from './verdict-section.js';
import { SignOffSection } from './sign-off-section.js';
import { FindingSection } from './finding-section.js';
import { DraftSection } from './draft-section.js';
import { SampleSection } from './sample-section.js';
import { ActionMessage, NO_CLAIMS_TEXT, SetupSection, panelSections } from './setup-section.js';
import { acEditorText } from '../ticket-spec.js';

const APPEARANCE = { supported: 'success', contradicted: 'removed', cannot_verify: 'moved' };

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

  const load = () => invoke('getPanel').then(setData);
  const loadDrafts = () => invoke('getTicketDrafts').then((r) => setDrafts(r?.drafts ?? []));
  useEffect(() => {
    load();
    loadDrafts();
  }, []);

  if (!data) return <Text>Loading…</Text>;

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
  const sections = {
    notChecked: <NotCheckedSection key="notChecked" line={data.notChecked} hasVerdict={Boolean(view)} ui={{ Heading, SectionMessage, Stack, Text }} />,
    verdict: <VerdictSection key="verdict" view={view} ui={{ Heading, Inline, Lozenge, SectionMessage, Stack, Text, User }} />,
    setup: <SetupSection key="setup" acs={acs} acText={acText} onAcText={setAcText} onSave={saveAcs} prLink={data.prLink}
      prRef={prRef} prReason={prReason} onPrRef={setPrRef} onPrReason={setPrReason} onLink={linkPr} message={message}
      ui={{ Button, DynamicTable, Heading, Inline, SectionMessage, Stack, Text, TextArea, Textfield, User }} />,
    sample: <SampleSection key="sample" sampleId={sampleId} onShow={setSampleId} onClose={() => setSampleId(null)}
      ui={{ Button, Heading, Inline, Lozenge, SectionMessage, Stack, Text }} />,
    signoff: (
      <Stack key="signoff" space="space.100">
        <SignOffSection panel={data.signoff} reason={signReason} onReason={setSignReason} onSignOff={signOff} error={signError}
          ui={{ Button, Heading, Inline, SectionMessage, Stack, Text, TextArea, User }} />
        {msg('signoff')}
      </Stack>
    ),
    verdicts: (
      <Stack key="verdicts" space="space.100">
        <Heading as="h3">Verdicts</Heading>
        {data.verdicts.length === 0 ? (
          <Text>{NO_CLAIMS_TEXT}</Text>
        ) : (
          <Stack space="space.100">
            {[...data.verdicts].reverse().slice(0, 10).map((v) => (
              <Box key={`${v.claimId}-${v.at}`}>
                <Inline space="space.100">
                  <Lozenge appearance={APPEARANCE[v.result] ?? 'default'}>{v.result.replace('_', ' ')}</Lozenge>
                  <Text>{v.type} · {v.at.slice(0, 16).replace('T', ' ')}</Text>
                </Inline>
                <Text>{v.reason}</Text>
              </Box>
            ))}
          </Stack>
        )}
      </Stack>
    ),
    drafts: (
      <Stack key="drafts" space="space.100">
        <DraftSection drafts={drafts} onCreate={createDraft} onReject={rejectDraftNow} error={draftError}
          ui={{ Box, Button, Heading, Inline, SectionMessage, Stack, Text }} />
        {msg('draft')}
      </Stack>
    ),
    reviews: (
      <Stack key="reviews" space="space.100">
        <Heading as="h3">Reviews (not verified)</Heading>
        {(data.reviews ?? []).length === 0 ? (
          <Text>No reviews. Ask the Agile Code Reviewer when a check cannot decide.</Text>
        ) : (
          <Stack space="space.100">
            {[...data.reviews].reverse().slice(0, 5).map((r) => (
              <Box key={`${r.prNumber}-${r.at}`}>
                <Inline space="space.100">
                  <Lozenge appearance={r.outcome === 'review' ? 'new' : 'removed'}>{r.outcome === 'review' ? 'review, not verified' : 'no valid review'}</Lozenge>
                  <Text>PR #{r.prNumber} · {r.at.slice(0, 16).replace('T', ' ')}</Text>
                </Inline>
                {(r.review?.findings ?? []).map((f) => <Text key={`${f.hunk}-${f.line}`}>{f.hunk} {f.file}:{f.line}: {f.text}</Text>)}
                {(r.review?.risks ?? []).map((x) => <Text key={x}>Risk: {x}</Text>)}
                {(r.review?.proposedChecks ?? []).map((c) => (
                  <Inline key={c.testName} space="space.100">
                    <Text>Proposed check for {c.ac}: {c.testName}. It must assert: {c.asserts}</Text>
                    {r.outcome === 'review' && <Button onClick={() => adopt(r.prNumber, c.testName)} isDisabled={adoptReason.trim().length < 5}>Adopt check</Button>}
                  </Inline>
                ))}
              </Box>
            ))}
            <TextArea placeholder="Reason to adopt a proposed check (at least 5 characters)" value={adoptReason} onChange={(e) => setAdoptReason(e.target.value)} />
            {msg('adopt')}
          </Stack>
        )}
      </Stack>
    ),
    approval: (
      <Stack key="approval" space="space.100">
        <Heading as="h3">Approval</Heading>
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
      </Stack>
    ),
    oldTest: (
      <Stack key="oldTest" space="space.100">
        <Heading as="h3">Approve an old test change</Heading>
        <Text>A person other than the claimant approves the removal or change of one old test. The issue property does not count.</Text>
        <Textfield placeholder="Test name, for example test_transfer_errors" value={testName} onChange={(e) => setTestName(e.target.value)} />
        <TextArea placeholder="Reason (at least 5 characters)" value={testReason} onChange={(e) => setTestReason(e.target.value)} />
        <Inline space="space.100">
          <Button onClick={() => approveTest('removal')} isDisabled={!testName.trim() || testReason.trim().length < 5}>Approve removal</Button>
          <Button onClick={() => approveTest('change')} isDisabled={!testName.trim() || testReason.trim().length < 5}>Approve change</Button>
        </Inline>
        {msg('oldTest')}
      </Stack>
    ),
    finding: <FindingSection key="finding" view={finding} findingRef={findingRef} onRef={setFindingRef} onShow={showFinding} error={findingError}
      ui={{ Button, Heading, Inline, SectionMessage, Stack, Text, Textfield }} />,
  };
  return (
    <Stack space="space.200">
      {panelSections(Boolean(view)).map((k) => sections[k])}
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
