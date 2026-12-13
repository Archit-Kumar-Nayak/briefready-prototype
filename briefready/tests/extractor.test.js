import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyseRequest, applyClientReply, assignReplyToItem } from '../src/extractor.js';

const checklist = JSON.parse(readFileSync(new URL('../data/checklist.json', import.meta.url), 'utf8'));
const vagueTerms = JSON.parse(readFileSync(new URL('../data/vague-terms.json', import.meta.url), 'utf8'));
const examples = JSON.parse(readFileSync(new URL('../data/examples.json', import.meta.url), 'utf8'));

test('Example 1: "Build a modern website quickly." -> 1 confirmed, 2 unclear, 7 missing (10%)', () => {
  const result = analyseRequest(examples[0].text, checklist, vagueTerms);
  assert.equal(result.summary.confirmed, 1);
  assert.equal(result.summary.unclear, 2);
  assert.equal(result.summary.missing, 7);
  assert.equal(result.readinessScore, 10);
});

test('Example 2: Photography portfolio -> at least 4 confirmed, "Clean" flagged Unclear', () => {
  const result = analyseRequest(examples[1].text, checklist, vagueTerms);
  assert.ok(result.summary.confirmed >= 4);
  assert.ok(result.readinessScore >= 40);
  const unclearItems = result.items.filter((i) => i.status === 'Unclear');
  assert.ok(unclearItems.some((i) => i.sourcePhrase.toLowerCase() === 'clean'));
});

test('Example 3: Startup booking app -> 3 confirmed, 3 unclear, 4 missing (30%)', () => {
  const result = analyseRequest(examples[2].text, checklist, vagueTerms);
  assert.equal(result.summary.confirmed, 3);
  assert.equal(result.summary.unclear, 3);
  assert.equal(result.summary.missing, 4);
  assert.equal(result.readinessScore, 30);
});

test('Empty input -> 0 confirmed, 0 unclear, 10 missing (0%)', () => {
  const result = analyseRequest('   ', checklist, vagueTerms);
  assert.equal(result.summary.confirmed, 0);
  assert.equal(result.summary.unclear, 0);
  assert.equal(result.summary.missing, 10);
  assert.equal(result.readinessScore, 0);
});

test('applyClientReply auto-updates matching items and increases readiness', () => {
  const initial = analyseRequest('Build a modern website quickly.', checklist, vagueTerms);
  assert.equal(initial.readinessScore, 10);

  const { analysis, updatedIds } = applyClientReply(
    initial,
    '5 pages, live by 20 January, budget $2,000.',
    checklist,
    vagueTerms
  );
  assert.ok(updatedIds.includes('pages_or_screens'));
  assert.ok(updatedIds.includes('deadline'));
  assert.ok(updatedIds.includes('budget'));
  assert.equal(analysis.summary.confirmed, 4);
  assert.equal(analysis.readinessScore, 40);
});

test('assignReplyToItem manually confirms an open item', () => {
  const initial = analyseRequest('Build a modern website quickly.', checklist, vagueTerms);
  const updated = assignReplyToItem(initial, 'design_direction', 'Like stripe.com');
  const designItem = updated.items.find((i) => i.id === 'design_direction');
  assert.equal(designItem.status, 'Confirmed');
  assert.equal(designItem.value, 'Like stripe.com');
  assert.equal(updated.summary.confirmed, 2);
});

test('Real-world phrasings: deadlines, budgets, design direction, and definition of done', () => {
  const messy =
    'Need a landing page by end of Q2, budget is 1500, dark theme, launched and tested on mobile.';
  const result = analyseRequest(messy, checklist, vagueTerms);
  const byId = Object.fromEntries(result.items.map((i) => [i.id, i]));

  assert.equal(byId.deadline.status, 'Confirmed');
  assert.match(byId.deadline.value, /end of Q2/i);
  assert.equal(byId.budget.status, 'Confirmed');
  assert.match(byId.budget.value, /budget is 1500/i);
  assert.equal(byId.design_direction.status, 'Confirmed');
  assert.match(byId.design_direction.value, /dark theme/i);
  assert.equal(byId.definition_of_done.status, 'Confirmed');
  assert.match(byId.definition_of_done.value, /launched and tested on mobile/i);
});

test('Real-world phrasings: ordinal dates, k-budgets, and within-a-month deadlines', () => {
  const messy = 'Web app within a month, 50k, match our current site.';
  const result = analyseRequest(messy, checklist, vagueTerms);
  const byId = Object.fromEntries(result.items.map((i) => [i.id, i]));

  assert.equal(byId.deadline.status, 'Confirmed');
  assert.equal(byId.budget.status, 'Confirmed');
  assert.equal(byId.design_direction.status, 'Confirmed');
});

test('Messy DM 1: Bullet-list e-commerce request with INR lakh budget', () => {
  const dm = [
    'Hey! Need an e-commerce store:',
    '- 8 pages',
    '- cart, checkout, and payments',
    '- live by 15th March',
    '- budget 1.5 lakh rupees',
  ].join('\n');
  const result = analyseRequest(dm, checklist, vagueTerms);
  const byId = Object.fromEntries(result.items.map((i) => [i.id, i]));

  assert.equal(byId.deliverable_type.status, 'Confirmed');
  assert.equal(byId.pages_or_screens.status, 'Confirmed');
  assert.equal(byId.features.status, 'Confirmed');
  assert.equal(byId.deadline.status, 'Confirmed');
  assert.equal(byId.budget.status, 'Confirmed');
});

test('Messy DM 2: Mobile app with iOS and Android + EOW deadline', () => {
  const dm = 'Can you build a mobile app for iOS and Android? Need it by EOW, 10-20k.';
  const result = analyseRequest(dm, checklist, vagueTerms);
  const byId = Object.fromEntries(result.items.map((i) => [i.id, i]));

  assert.equal(byId.deliverable_type.status, 'Confirmed');
  assert.equal(byId.devices_or_platform.status, 'Confirmed');
  assert.equal(byId.deadline.status, 'Confirmed');
  assert.equal(byId.budget.status, 'Confirmed');
});

test('Messy DM 3: Vague ASAP + simple wording flags Unclear', () => {
  const dm = 'Need a simple dashboard ASAP, maybe under 2k.';
  const result = analyseRequest(dm, checklist, vagueTerms);
  const unclear = result.items.filter((i) => i.status === 'Unclear');

  assert.ok(unclear.length >= 2);
});

test('Messy DM 4: Content provider and decision-maker phrasing', () => {
  const dm =
    'Website for our clinic. Copy will be provided by our team. Approved by Dr. Rao.';
  const result = analyseRequest(dm, checklist, vagueTerms);
  const byId = Object.fromEntries(result.items.map((i) => [i.id, i]));

  assert.equal(byId.deliverable_type.status, 'Confirmed');
  assert.equal(byId.content_provider.status, 'Confirmed');
  assert.equal(byId.decision_maker.status, 'Confirmed');
});

test('Messy DM 5: Next sprint + reference sites + live and tested', () => {
  const dm = 'Landing page for next sprint, reference sites attached, live and tested.';
  const result = analyseRequest(dm, checklist, vagueTerms);
  const byId = Object.fromEntries(result.items.map((i) => [i.id, i]));

  assert.equal(byId.deliverable_type.status, 'Confirmed');
  assert.equal(byId.deadline.status, 'Confirmed');
  assert.equal(byId.design_direction.status, 'Confirmed');
  assert.equal(byId.definition_of_done.status, 'Confirmed');
});

test('Messy DM 6: HTML/script-like input is handled safely as plain text', () => {
  const dm = '<script>alert("xss")</script> Need a website by EOM, $3,000.';
  const result = analyseRequest(dm, checklist, vagueTerms);
  const byId = Object.fromEntries(result.items.map((i) => [i.id, i]));

  assert.equal(byId.deliverable_type.status, 'Confirmed');
  assert.equal(byId.deadline.status, 'Confirmed');
  assert.equal(byId.budget.status, 'Confirmed');
});
