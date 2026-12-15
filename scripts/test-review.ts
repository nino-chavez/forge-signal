import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  existsSync,
  mkdtempSync,
  writeFileSync,
  readFileSync,
  rmSync,
  readdirSync,
  unlinkSync,
  createWriteStream,
} from 'node:fs';
import { finished } from 'node:stream/promises';
import PDF from 'pdfkit';
import { desktop, prepare, route, run } from '../src/documents/review.js';

test('route by stakes and writer', () => {
  assert.deepEqual(route({ scope: 'routine', writer: 'codex' }).reviewers, []);
  for (const writer of ['claude', 'codex'] as const) {
    const base = { scope: 'decision', writer };
    assert.deepEqual(route(base).reviewers, [writer === 'codex' ? 'claude' : 'codex']);
    assert.throws(() => route({ ...base, final: true }));
    assert.throws(() => route({ ...base, trigger: 'typo' }));
    for (const trigger of ['commitment', 'conflict', 'dispute', 'repeat', 'requested']) {
      assert.equal(route({ ...base, trigger }).drafts, 2);
      assert.deepEqual(route({ ...base, trigger, final: true }).reviewers, ['codex', 'claude']);
    }
  }
});

test('anonymous multi-page handoff, both transports and release gates', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'fixture-'));
  const old = process.env.PATH;
  t.after(() => {
    process.env.PATH = old;
    rmSync(root, { recursive: true, force: true });
  });
  const pdf = join(root, 'codex.pdf'),
    other = join(root, 'claude.pdf'),
    evidence = join(root, 'brief.txt');
  for (const file of [pdf, other]) {
    const d = new PDF({ info: { Author: file } });
    const stream = d.pipe(createWriteStream(file));
    d.text('Pine Library Saturday hours')
      .addPage()
      .text(file === pdf ? 'Propose a trial' : 'Request visitor data');
    d.end();
    await finished(stream);
  }
  writeFileSync(evidence, 'The library director asked about Saturday queues.');
  const opts = { scope: 'decision', writer: 'codex' as const, pdf, evidence };
  const job = join(root, 'job');
  assert.throws(() => prepare(job, { ...opts, trigger: 'requested' }));
  assert.throws(() => prepare(job, { ...opts, trigger: 'requested', other: pdf }));
  prepare(job, { ...opts, trigger: 'requested', other });
  const blind = join(job, 'blind');
  assert.deepEqual(readdirSync(blind).sort(), [
    'A-1.png',
    'A-2.png',
    'B-1.png',
    'B-2.png',
    'evidence.txt',
    'prompt.txt',
  ]);
  const rubric = readFileSync(join(blind, 'prompt.txt'), 'utf8');
  for (const cue of ['original ask', 'newcomer', 'invented requirements', 'private chats', 'what the requester can relay', 'alternative goal'])
    assert.ok(rubric.includes(cue), cue);
  assert.doesNotMatch(readFileSync(join(blind, 'prompt.txt'), 'utf8'), /claude|codex/i);
  assert.throws(() => run(job), /Missing/);
  // Fake binaries consume the actual image arguments or stream. No network.
  process.env.PATH = root + ':' + old;
  for (const model of ['codex', 'claude'])
    writeFileSync(
      join(root, model),
      `#!/usr/bin/env node
const fs=require('fs'), data=fs.readFileSync(0,'utf8');
const claude=process.argv[1].endsWith('claude');
const blocks=claude?JSON.parse(data).message.content:[];
const prompt=claude?blocks[0].text:data.split('\\nImage order:')[0];
const r=JSON.parse(prompt.slice(prompt.indexOf('{')));
const images=claude?blocks.filter(b=>b.type==='image').map(b=>Buffer.from(b.source.data,'base64')):process.argv.filter(s=>s.endsWith('.png')).map(s=>fs.readFileSync(s));
if (images.length!==Object.keys(r.pages).length || !images.every(b=>b[0]===137) || !data.includes('library director'))process.exit(1);
for (const n in r.pages)r.pages[n]='Legible';
for(const draft of Object.values(r.scores))for(const key of Object.keys(draft))draft[key]=4;
const result=JSON.stringify({...r,opening:'Trial',evidence:'Supported',synthesis:'Clear',verdict:'release'});
if(claude && (!process.argv.includes('--verbose') || !process.argv.includes('--no-session-persistence')))process.exit(1);
if(!claude && !process.argv.includes('--ephemeral'))process.exit(1);
fs.writeFileSync(process.argv[1]+'.cwd',process.cwd());
if(claude && fs.existsSync(process.argv[1]+'.fail'))process.exit(1);
console.log(claude?JSON.stringify({type:'result',result}):result);
`,
      { mode: 0o700 },
    );
  const single = join(root, 'single');
  prepare(single, opts);
  assert.deepEqual(
    run(single, true).reports.map((r) => r.reviewer),
    ['claude'],
  );
  const session = 'local_12345678-1234-1234-1234-123456789abc';
  const scratch = () => readFileSync(join(root, 'claude.cwd'), 'utf8');
  assert.equal(existsSync(scratch()), false);
  assert.equal(run(single).cleanup, undefined);
  const fallback = join(root, 'fallback');
  prepare(fallback, opts);
  writeFileSync(join(root, 'claude.fail'), '1');
  assert.throws(() => run(fallback, true), /incomplete/);
  assert.equal(existsSync(scratch()), false);
  unlinkSync(join(root, 'claude.fail'));
  assert.throws(() => desktop(fallback, 'by-title'), /exact/);
  assert.equal(desktop(fallback, session)?.action, 'await report');
  assert.throws(() => desktop(fallback, session, true), /validate/);
  assert.throws(() => run(fallback, true), /Missing claude/);
  const imported = join(fallback, 'claude.json');
  const data = JSON.parse(readFileSync(join(single, 'claude.json'), 'utf8'));
  writeFileSync(imported, JSON.stringify(data));
  assert.throws(() => desktop(fallback, session, true), /review ID/);
  const packet = JSON.parse(readFileSync(join(fallback, 'private.json'), 'utf8'));
  writeFileSync(imported, JSON.stringify({...data, id:packet.id, verdict:'revise'}));
  assert.equal(run(fallback).cleanup?.action, 'archive');
  assert.throws(() => desktop(fallback, session.slice(0,-1)+'d', true), /Different/);
  assert.equal(desktop(fallback, session, true)?.action, 'archived');
  assert.equal(desktop(fallback, session, true)?.action, 'archived');
  assert.equal(run(fallback).issues, true);
  assert.equal(run(fallback).cleanup?.action, 'archived');
  assert.ok(!readdirSync(join(fallback, 'blind')).some(f=>f.includes('claude')));
  const reversed = join(root, 'reversed');
  prepare(reversed, { ...opts, writer: 'claude' });
  assert.throws(() => desktop(reversed, session), /No Claude/);
  assert.deepEqual(
    run(reversed, true).reports.map((r) => r.reviewer),
    ['codex'],
  );
  assert.equal(run(job, true).next, 'consolidate and review final');
  const final = join(root, 'final');
  prepare(final, { ...opts, trigger: 'requested', final: true });
  assert.equal(run(final, true).next, 'owner review');
  const report = join(final, 'claude.json');
  const r = JSON.parse(readFileSync(report, 'utf8'));
  for (const change of [
    { id: 'old' },
    { pages: {} },
    { scores: { A: { ...r.scores.A, voice: 6 } } },
    { evidence: '' },
  ]) {
    writeFileSync(report, JSON.stringify({ ...r, ...change }));
    assert.throws(() => run(final), /Invalid/);
  }
  for (const change of [
    { blockers: ['Unsupported'] },
    { scores: { A: { ...r.scores.A, reasoning: 3 } } },
    { verdict: 'revise' },
  ]) {
    writeFileSync(report, JSON.stringify({ ...r, ...change }));
    assert.equal(run(final).issues, true);
  }
  unlinkSync(report);
  assert.throws(() => run(final), /Missing/);
  writeFileSync(join(final, 'blind', 'A-2.png'), 'changed');
  assert.throws(() => run(final), /changed/);
  writeFileSync(pdf, 'new');
  assert.throws(() => run(job), /changed/);
});

test('distinguish a disputed release boundary from differences in polish', async () => {
  const { disagreements, firstRead, calibration } = await import('../src/documents/calibration.js');
  assert.match(firstRead.guidance, /practical consequence/);
  assert.match(calibration, /missing reasoning at most 3/);
  assert.deepEqual(disagreements({voice:4, structure:3, visuals:2}, {voice:5, structure:4, visuals:5}), ['structure','visuals']);
});
