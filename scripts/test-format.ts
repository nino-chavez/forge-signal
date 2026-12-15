import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Command } from 'commander';
import { registerFormat } from '../src/cli/format.js';
import { registerDocuments } from '../src/cli/document.js';
import { initPlan } from '../src/cli/deck.js';
import { selectFormat } from '../src/documents/format.js';

const talk = {
  intent: 'explain', audience: 'New and experienced volunteers', role: 'team',
  outcome: 'Use a source record to review a correction', familiarity: 'mixed',
  delivery: 'live', visuals: 'none', minutes: 5, detail: 'context', noSlides: true,
};
const select = (overrides: object) => selectFormat({ ...talk, ...overrides });

test('same talk changes format with delivery, visual need and assumed knowledge', () => {
  assert.equal(select({}).primary, 'walkthrough');
  assert.equal(select({ visuals: 'project' }).primary, 'walkthrough');
  assert.equal(select({ noSlides: false }).primary, 'walkthrough');
  assert.equal(select({ detail: 'brief', familiarity: 'familiar' }).primary, 'speaker-notes');
  assert.equal(select({ detail: 'brief', familiarity: 'new' }).primary, 'walkthrough');
  const visual = { detail: 'brief', noSlides: false, visuals: 'project' };
  assert.equal(select(visual).primary, 'deck');
  for (const delivery of ['both','async'])
    assert.equal(select({ ...visual, delivery }).primary, 'walkthrough');
  assert.equal(select({ intent: 'demonstrate', visuals: 'live-demo' }).primary, 'demo');
  assert.equal(select({ intent: 'demonstrate', delivery: 'async', visuals: 'live-demo' }).primary, 'walkthrough');
});

test('intent separates a decision from a talk about a decision', () => {
  assert.equal(select({ outcome: 'Explain how the architecture and vendor decision were reviewed' }).primary, 'walkthrough');
  for (const [intent, profile] of Object.entries({
    'compare-vendors':'vendor-selection', 'decide':'solution-plan', 'record-architecture':'adr',
  })) assert.equal(select({ intent }).profile, profile);
  assert.equal(select({ intent: 'compare-vendors', role: 'sponsor' }).profile, 'client-recommendation');
  const slides = select({ intent: 'decide', role: 'sponsor', requested: 'deck', noSlides: false });
  assert.equal(slides.workflow, 'deck');
  assert.equal(slides.profile, 'client-recommendation');
  assert.equal(slides.explicit, true);
  assert.equal(select({ requested: 'guide', delivery: 'async' }).primary, 'guide');
});

test('match practice, task and lookup needs without defaulting to slides', () => {
  for (const [intent, primary] of Object.entries({
    teach:'guide', execute:'guide', specify:'specification', lookup:'reference',
    answer:'reply', update:'update', discuss:'discussion',
  })) assert.equal(select({intent}).primary, primary);
  assert.equal(select({ intent:'teach', practice:true }).primary, 'workshop');
  assert.equal(select({ intent:'teach', practice:true, delivery:'async' }).primary, 'guide');
});

test('reject ambiguous, incomplete and contradictory fields', () => {
  for (const change of [{requested:'deck'}, {delivery:'room'}, {audience:' '}, {outcome:''},
    {noSlides:'false'}, {minutes:0}, {role:'unknown'}, {intent:'maybe'}, {familiarity:null},
    {requested:'pdf'}, {noSlide:true}, {visuals:undefined}]) assert.throws(() => select(change));
});

test('handoff honors duration, reader and selected workflow', t => {
  const root = mkdtempSync(join(tmpdir(), 'format-'));
  t.after(() => rmSync(root, { recursive:true, force:true }));
  const brief = join(root, 'brief.json'), plan = join(root, 'deck.json');
  const cmd = new Command();
  registerFormat(cmd);
  registerDocuments(cmd);
  const call = (...args: string[]) => cmd.parse(args, {from:'user'});
  const printed = t.mock.method(console, 'log', () => {});
  call('format','init',brief);
  assert.throws(() => call('format','init',brief), /EEXIST/);
  const put = (o: object) => writeFileSync(brief, JSON.stringify({ ...talk, ...o }));
  put({});
  call('format','select',brief);
  assert.equal(JSON.parse(printed.mock.calls.at(-1)!.arguments[0]).primary, 'walkthrough');
  assert.throws(() => initPlan(plan, 5, 300, brief), /walkthrough/);
  assert.throws(() => call('document','plan','auto','--brief',brief), /walkthrough/);
  put({intent:'compare-vendors'});
  assert.throws(() => call('document','plan','adr','--brief',brief), /vendor-selection/);
  put({requested:'deck', noSlides:false});
  assert.throws(() => initPlan(plan, 5, 360, brief), /time/);
  initPlan(plan, 5, 300, brief);
  const out = JSON.parse(readFileSync(plan,'utf8'));
  assert.equal(out.audience, talk.audience);
  assert.equal(out.takeaway, talk.outcome);
  assert.equal(out.formatContext.delivery, talk.delivery);
});
