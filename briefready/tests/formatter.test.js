import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyseRequest } from '../src/extractor.js';
import { getPrioritisedQuestions, buildClientMessage, exportBrief } from '../src/formatter.js';

const checklist = JSON.parse(readFileSync(new URL('../data/checklist.json', import.meta.url), 'utf8'));
const vagueTerms = JSON.parse(readFileSync(new URL('../data/vague-terms.json', import.meta.url), 'utf8'));

test('getPrioritisedQuestions puts blocking items before non-blocking items', () => {
  const analysis = analyseRequest('Build a modern website quickly.', checklist, vagueTerms);
  const questions = getPrioritisedQuestions(analysis.items);
  assert.equal(questions.length, 9);
  const firstNonBlockingIdx = questions.findIndex((q) => !q.blocking);
  const lastBlockingIdx = questions.map((q) => q.blocking).lastIndexOf(true);
  assert.ok(lastBlockingIdx < firstNonBlockingIdx);
});

test('buildClientMessage includes numbered questions and polite framing', () => {
  const analysis = analyseRequest('Build a modern website quickly.', checklist, vagueTerms);
  const msg = buildClientMessage(analysis.items);
  assert.ok(msg.includes('1. [Blocking]'));
  assert.ok(msg.includes('Thanks!'));
});

test('exportBrief includes Team Sign-off section only in team mode', () => {
  const analysis = analyseRequest('Build a modern website quickly.', checklist, vagueTerms);
  const freelancerMd = exportBrief(analysis, { mode: 'freelancer', format: 'markdown' });
  const teamMd = exportBrief(analysis, {
    mode: 'team',
    format: 'markdown',
    teamMeta: { decisionOwner: 'Alex', approvedBy: 'Sam', signOff: 'Approved' },
  });
  assert.ok(!freelancerMd.includes('## Team Sign-off'));
  assert.ok(teamMd.includes('## Team Sign-off'));
  assert.ok(teamMd.includes('Decision owner: Alex'));
  assert.ok(teamMd.includes('Sign-off status: Approved'));
});
