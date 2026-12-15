import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createWriteStream, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { finished } from 'node:stream/promises';
import PDF from 'pdfkit';
import { initPlan, checkPlan, preparePlan, prepareRender, reviewDeck } from '../src/cli/deck.js';

test('two isolated reads, design gate, whole PDF and stale review protection', async t => {
  const root = mkdtempSync(join(tmpdir(), 'deck-'));
  const path = (name: string) => join(root, name);
  const old = process.env.PATH;
  t.after(() => {
    process.env.PATH = old;
    rmSync(root, { recursive: true, force: true });
  });
  const plan = path('content.json'), evidence = path('sources.txt'), pre = path('plan');
  const get = (f: string) => readFileSync(f, 'utf8');
  initPlan(plan, 2, 60);
  assert.throws(() => initPlan(plan, 2, 60), /EEXIST/);
  assert.throws(() => checkPlan(plan), /occasion/);
  const draft = JSON.parse(get(plan), (_, v) => v === '' ? 'NOTES_ONLY' : v);
  for (const [i, s] of draft.slides.entries()) {
    s.headline = 'Library ' + i;
    s.copy = 'PUBLIC_COPY';
  }
  draft.slides[1].seconds = 45;
  writeFileSync(plan, JSON.stringify(draft));
  assert.throws(() => checkPlan(plan), /timings/);
  draft.slides[1].seconds = 25;
  const original = JSON.stringify(draft);
  writeFileSync(plan, original);
  writeFileSync(evidence, 'SOURCE_ONLY');
  assert.equal(preparePlan(pre, plan, evidence).remaining, 5);
  const cold = path('plan/cold/blind');
  assert.deepEqual(readdirSync(cold).sort(), ['copy.txt','prompt.txt']);
  assert.doesNotMatch(get(join(cold, 'copy.txt')), /NOTES_ONLY|SOURCE_ONLY/);
  assert.throws(() => reviewDeck(pre), /Missing/);
  const pdf = path('slides.pdf');
  async function makePDF(count: number) {
    const d = new PDF({ autoFirstPage: false });
    const out = d.pipe(createWriteStream(pdf));
    for (let i = 0; i < count; i++) d.addPage().text('Library ' + i);
    d.end();
    await finished(out);
  }
  await makePDF(1);
  assert.throws(() => prepareRender(path('early'), pre, pdf), /ENOENT|Missing/);
  process.env.PATH = root + ':' + old;
  for (const model of ['claude', 'codex']) {
    writeFileSync(path(model), `#!/usr/bin/env node
const fs=require('fs'), data=fs.readFileSync(0,'utf8');
const claude=process.argv[1].endsWith('claude');
const blocks=claude ? JSON.parse(data).message.content : [];
const text=claude ? blocks.filter(x=>x.type==='text').map(x=>x.text).join('\\n') : data;
const prompt=claude ? blocks[0].text : text.split(/\\n(Image order:|copy.txt|evidence.txt)/)[0];
const r=JSON.parse(prompt.slice(prompt.indexOf('{')));
const cold='clarity' in r.scores.A, rendered='visuals' in r.scores.A;
const images=claude ? blocks.filter(x=>x.type==='image').length : process.argv.filter(x=>x.endsWith('.png')).length;
if(images!==(rendered?2:0)||!text.includes('PUBLIC_COPY')||text.includes('NOTES_ONLY')===cold||text.includes('SOURCE_ONLY')===cold) process.exit(1);
if(Object.keys(r.pages).length!==2||text.includes('OTHER_REVIEW')) process.exit(1);
for(const n in r.pages)r.pages[n]='Clear';
for(const k in r.scores.A)r.scores.A[k]=5;
const result=JSON.stringify({...r,opening:'Library',synthesis:'OTHER_REVIEW',evidence:'Clear',verdict:'release'});
console.log(claude?JSON.stringify({type:'result',result}):result);
`, {mode:0o700});
  }
  const result = reviewDeck(pre, true);
  assert.deepEqual(result.reports.map(r => r.reviews.length), [2,2]);
  const report = path('plan/cold/claude.json'), raw = get(report);
  const r = JSON.parse(raw);
  r.scores.A.clarity = 3;
  writeFileSync(report, JSON.stringify(r));
  assert.throws(() => prepareRender(path('blocked'), pre, pdf), /Resolve/);
  writeFileSync(report, raw);
  assert.throws(() => prepareRender(path('short'), pre, pdf), /page count/);
  await makePDF(2);
  const output = path('rendered');
  prepareRender(output, pre, pdf);
  assert.equal(reviewDeck(output, true).next, 'owner review');
  const final = join(output,'codex.json'), data = get(final);
  writeFileSync(final, JSON.stringify({ ...JSON.parse(data), pages: {} }));
  assert.throws(() => reviewDeck(output), /coverage/);
  writeFileSync(final, data);
  for (const file of [plan, evidence, pdf, report, join(output,'blind','A-2.png')]) {
    const before = readFileSync(file);
    writeFileSync(file, 'different');
    assert.throws(() => reviewDeck(output), /changed/);
    writeFileSync(file, before);
  }
});
