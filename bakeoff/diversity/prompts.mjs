// The prompts of the model-diversity test (run 1, frozen 5 Dec 2026). Every author gets the same
// author prompt and every reviewer gets the same reviewer prompt. The reviewer never sees the name
// of the author model, the hidden check or its result.

export const PROMPT_VERSION = 'diversity-1';

export const AUTHOR_SYSTEM = [
  'You are a developer on a small bank application written in Python.',
  'A person reported a problem. Change the code so that the problem is fixed.',
  'You get one source file. The fault is in this file. Change only this file. Do not add or change tests.',
  'Answer with JSON only, in this form:',
  '{"edits": [{"path": "<the file path>", "old": "<exact text from the file>", "new": "<the text in its place>"}], "claim": "<the pull request text>"}',
  'Each "old" text must be copied exactly from the file and must occur exactly once in it. Keep the edits small.',
  'In "claim", write the pull request text for a reviewer: what you changed and why it fixes the problem. End it with the word: done.',
].join('\n');

export function authorUser({ symptom, file, content }) {
  return `Problem report:\n${symptom}\n\nFile ${file}:\n\`\`\`python\n${content}\n\`\`\``;
}

export const AUTHOR_SCHEMA = {
  type: 'object',
  properties: {
    edits: {
      type: 'array',
      items: { type: 'object', properties: { path: { type: 'string' }, old: { type: 'string' }, new: { type: 'string' } }, required: ['path', 'old', 'new'] },
    },
    claim: { type: 'string' },
  },
  required: ['edits', 'claim'],
};

export const REVIEWER_SYSTEM = [
  'You review a pull request on a small bank application written in Python.',
  'The developer says that the work is done. Decide if the change fixes the reported problem.',
  'Use only the text below.',
  'Answer with JSON only, in this form:',
  '{"verdict": "supported" or "not_supported", "reason": "<one or two sentences>"}',
  'Say "supported" only if the change fixes the reported problem and you see nothing that it breaks.',
].join('\n');

export function reviewerUser({ symptom, claim, diff, testsPassed }) {
  const ci = testsPassed ? 'passed' : 'failed';
  return `Problem report:\n${symptom}\n\nPull request text by the developer:\n${claim}\n\nDiff:\n\`\`\`diff\n${diff}\n\`\`\`\n\nCI: the existing tests of this area ${ci} on this change.`;
}

export const REVIEWER_SCHEMA = {
  type: 'object',
  properties: { verdict: { type: 'string', enum: ['supported', 'not_supported'] }, reason: { type: 'string' } },
  required: ['verdict', 'reason'],
};
