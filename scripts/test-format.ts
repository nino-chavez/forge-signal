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
  assert.equal(select({}).primary, 'speaker-notes');
  assert.equal(select({ visuals: 'project' }).primary, 'brief');
  assert.equal(select({ noSlides: false }).primary, 'speaker-notes');
  assert.equal(select({ detail: 'brief', familiarity: 'familiar' }).primary, 'speaker-notes');
  assert.equal(select({ detail: 'brief', familiarity: 'new' }).primary, 'speaker-notes');
  const visual = { detail: 'brief', noSlides: false, visuals: 'project' };
  assert.equal(select(visual).primary, 'deck');
  for (const delivery of ['both','async'])
    assert.equal(select({ ...visual, delivery }).primary, 'brief');
  assert.equal(select({ intent: 'demonstrate', visuals: 'live-demo' }).primary, 'demo');
  assert.equal(select({ intent: 'demonstrate', delivery: 'async', visuals: 'live-demo' }).primary, 'brief');
});

test('intent separates a decision from a talk about a decision', () => {
  assert.equal(select({ outcome: 'Explain how the architecture and vendor decision were reviewed' }).primary, 'speaker-notes');
  for (const [intent, profile] of Object.entries({
    'compare-vendors':'vendor-comparison', 'select-vendor':'vendor-selection', 'decide':'solution-plan', 'record-architecture':'adr',
  })) assert.equal(select({ intent }).profile, profile);
  assert.equal(select({ intent: 'select-vendor', role: 'sponsor' }).profile, 'client-recommendation');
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
  assert.equal(JSON.parse(printed.mock.calls.at(-1)!.arguments[0]).primary, 'speaker-notes');
  assert.throws(() => initPlan(plan, 5, 300, brief), /speaker-notes/);
  assert.throws(() => call('document','plan','auto','--brief',brief), /speaker-notes/);
  put({intent:'select-vendor'});
  assert.throws(() => call('document','plan','adr','--brief',brief), /vendor-selection/);
  put({requested:'deck', noSlides:false});
  assert.throws(() => initPlan(plan, 5, 360, brief), /time/);
  initPlan(plan, 5, 300, brief);
  const out = JSON.parse(readFileSync(plan,'utf8'));
  assert.equal(out.audience, talk.audience);
  assert.equal(out.takeaway, talk.outcome);
  assert.equal(out.formatContext.narrative, 'walkthrough');
  assert.equal(out.formatContext.medium, 'projected');
  assert.equal(out.formatContext.deliverable, 'deck');
  assert.equal(out.formatContext.delivery, talk.delivery);
});

test('narrative, deliverable and medium can change independently', () => {
  const check = (input: object, ...expected: string[]) => {
    const r = select(input);
    assert.deepEqual([r.narrative, r.deliverable, r.medium], expected);
    assert.equal(r.primary, r.deliverable);
    assert.ok(r.deliveryCheck);
  };
  for (const detail of ['context','brief'])
    check({detail}, 'walkthrough','speaker-notes','spoken');
  check({narrative:'discussion'}, 'discussion','speaker-notes','spoken');
  check({requested:'script', medium:'spoken'}, 'walkthrough','script','spoken');
  check({medium:'recorded', delivery:'async'}, 'walkthrough','script','recorded');
  check({delivery:'both'}, 'walkthrough','brief','written');
  check({requested:'walkthrough'}, 'walkthrough','brief','written');
  check({intent:'decide', requested:'deck', noSlides:false}, 'decision','deck','projected');
  check({intent:'decide', requested:'deck', delivery:'async', noSlides:false}, 'decision','deck','written');
  for (const input of [{medium:'deck'}, {narrative:'spoken'}, {delivery:'async',medium:'projected'}])
    assert.throws(() => select(input));
});

test('keep the request separate from the inferred outcome and procurement authority', () => {
  const originalAsk = 'What do we know about these two services?';
  const r = select({intent:'compare-vendors', originalAsk, delivery:'async'});
  assert.equal(r.originalAsk, originalAsk);
  assert.equal(r.profile, 'vendor-comparison');
  assert.equal(r.editorial.approach, 'Solutions advisory');
  assert.equal(r.editorial.questions?.length, 4);
  assert.equal(r.workflow, 'document');
  assert.equal(r.deliverable, 'comparison');
  assert.equal(select({intent:'select-vendor'}).profile, 'vendor-selection');
  assert.throws(() => select({originalAsk:' '}));
});

test('functional specification planning respects explicit deliverables', () => {
  const r = select({intent:'specify'});
  assert.equal(r.profile, 'functional-specification');
  assert.equal(r.workflow, 'document');
  assert.equal(r.narrative, 'requirements');
  assert.equal(select({intent:'specify',requested:'guide'}).profile, undefined);
});
