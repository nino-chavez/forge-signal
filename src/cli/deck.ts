import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Command } from 'commander';
import { readBrief, selectFormat } from '../documents/format.js';
import { load, prompt, render, run, type Job } from '../documents/review.js';

const read = (p: string) => readFileSync(p, 'utf8');
const json = (v: unknown) => JSON.stringify(v, null, 2);
const save = (p: string, s: string) => writeFileSync(p, s, { flag: 'wx', mode: 0o600 });
const digest = (p: string) => createHash('sha256').update(readFileSync(p)).digest('hex');
const fields = ['occasion', 'audience', 'priorKnowledge', 'problem', 'takeaway', 'action', 'issuerRules'];
const slideFields = ['purpose', 'headline', 'copy', 'transition', 'notes', 'sources'];
const empty = (keys: string[]) => Object.fromEntries(keys.map(k => [k, '']));
const positive = (n: number) => Number.isSafeInteger(n) && n > 0;

export function initPlan(file: string, count: number, seconds: number, briefPath?: string) {
  const brief = briefPath ? readBrief(briefPath) : undefined;
  const selection = brief && selectFormat(brief);
  if (selection && selection.deliverable !== 'deck')
    throw Error('Selected ' + selection.primary + '. ' + selection.reason);
  if (brief?.minutes && seconds > brief.minutes * 60)
    throw Error('Deck exceeds the available delivery time');
  if (!positive(count) || !positive(seconds) || count > seconds)
    throw Error('Supply positive whole slides and seconds, at least one second per slide');
  save(file, json({
    ...empty(fields), seconds,
    ...(brief && selection ? {
      audience: brief.audience, takeaway: brief.outcome,
      formatContext: selection,
    } : {}),
    slides: Array.from({ length: count }, () => ({
      ...empty(slideFields), seconds: Math.floor(seconds / count),
    })),
  }) + '\n');
}

export function checkPlan(file: string) {
  const plan = JSON.parse(read(file));
  const check = (item: Record<string, unknown>, keys: string[], label: string) => {
    for (const k of keys) {
      const v = item?.[k];
      if (typeof v !== 'string' || !v.trim()) throw Error(label + ' needs ' + k);
    }
    if (typeof item.seconds !== 'number' || !positive(item.seconds))
      throw Error(label + ' needs a positive whole number of seconds');
  };
  check(plan, fields, 'Brief');
  if (!Array.isArray(plan.slides) || !plan.slides.length) throw Error('No slides');
  let total = 0;
  // Whitelist visible text. Never stringify the whole plan into the cold packet.
  const copy = plan.slides.map((s: Record<string, unknown>, i: number) => {
    const key = 'slide-' + (i + 1);
    check(s, slideFields, key);
    total += Number(s.seconds);
    return [key, s.headline, s.copy].join('\n');
  }) as string[];
  if (total > plan.seconds) throw Error('Slide timings exceed the talk duration');
  return { copy, seconds: total, remaining: plan.seconds - total };
}

type Stage = NonNullable<Job['stage']>;
const planStages = ['cold', 'editorial'] as const;
const models = ['codex', 'claude'];
function packet(dir: string, stage: Stage, inputs: Record<string, string>,
                copy: string[], material: string, pdf?: string) {
  mkdirSync(dir, { mode: 0o700 });
  const blind = join(dir, 'blind');
  mkdirSync(blind, { mode: 0o700 });
  const pages = pdf ? render(pdf, blind, 'A') : copy.map((_, i) => 'slide-' + (i + 1));
  if (pages.length !== copy.length) throw Error('PDF page count differs from the plan');
  const job: Job = {
    stage, id: randomUUID(), inputs, pages, files: {},
    key: ['A'],
  };
  const file = stage === 'cold' ? 'copy.txt' : 'evidence.txt';
  save(join(blind, file), stage === 'cold' ? copy.join('\n\n') : material);
  save(join(blind, 'prompt.txt'), prompt(job));
  for (const n of [file, 'prompt.txt', ...(pdf ? pages : [])])
    job.files[n] = digest(join(blind, n));
  save(join(dir, 'private.json'), json(job));
  load(dir);
  return blind;
}

export function preparePlan(dir: string, plan: string, evidence: string) {
  plan = resolve(plan);
  evidence = resolve(evidence);
  const inputs: Record<string, string> = { [plan]: digest(plan), [evidence]: digest(evidence) };
  const { copy, ...timing } = checkPlan(plan);
  const records = read(evidence);
  if (!records.trim() || records.includes('\0')) throw Error('Supply plain text evidence');
  const material = 'Brief and plan\n' + read(plan) + '\nRecords\n' + records;
  mkdirSync(dir, { mode: 0o700 });
  const cold = packet(join(dir, 'cold'), 'cold', inputs, copy, '');
  const editorial = packet(join(dir, 'editorial'), 'editorial', inputs, copy, material);
  save(join(dir, 'plan.json'), json({ plan, evidence }));
  return { cold, editorial, slides: copy.length, ...timing };
}

function verifyPair(dir: string) {
  const { plan, evidence } = JSON.parse(read(join(dir, 'plan.json')));
  const inputs: Record<string, string> = { [plan]: digest(plan), [evidence]: digest(evidence) };
  for (const stage of planStages) {
    const job = load(join(dir, stage));
    if (job.stage !== stage || json(job.inputs) !== json(inputs))
      throw Error('Mismatched plan review');
  }
  return { plan, inputs };
}

export function reviewDeck(dir: string, send = false) {
  const reports = [];
  const errors = [];
  const planning = !dirIsRender(dir);
  if (planning) verifyPair(dir);
  for (const stage of planning ? planStages : ['rendered']) {
    try {
      const result = run(planning ? join(dir, stage) : dir, send);
      reports.push({ stage, reviews: result.reports, issues: result.issues, cleanup: result.cleanup });
    } catch (error) {
      errors.push(stage + ': ' + String(error));
    }
  }
  if (errors.length) throw Error(errors.join('\n'));
  const issues = reports.some(r => r.issues);
  return { reports, issues, next: issues ? 'resolve findings and repeat' :
    planning ? 'editor checks findings before design' : 'owner review' };
}

function dirIsRender(dir: string) {
  if (existsSync(join(dir, 'plan.json'))) return false;
  if (load(dir).stage !== 'rendered') throw Error('Use the plan review root or rendered packet');
  return true;
}

export function prepareRender(dir: string, previous: string, pdf: string) {
  const { plan, inputs } = verifyPair(previous);
  // Bind the exact reviews to the render so replacement or removal invalidates it.
  for (const name of ['plan.json', ...planStages.flatMap(stage =>
    ['private', ...models].map(m => join(stage, m + '.json')))]) {
    const path = resolve(previous, name);
    inputs[path] = digest(path);
  }
  if (reviewDeck(previous).issues) throw Error('Resolve plan reviews before design');
  pdf = resolve(pdf);
  inputs[pdf] = digest(pdf);
  const { copy } = checkPlan(plan);
  const material = read(join(previous, 'editorial', 'blind', 'evidence.txt'));
  const blind = packet(dir, 'rendered', inputs, copy, material, pdf);
  return { blind, slides: copy.length };
}

export function registerDeck(program: Command) {
  const cmd = program.command('deck').description('Plan copy and review the complete rendered presentation');
  cmd.command('init <plan>').description('Create a blank content brief and timed per-slide copy plan').requiredOption('--slides <n>').requiredOption('--seconds <n>')
    .option('--brief <file>', 'Check format and carry the audience and outcome into the plan')
    .action((file, o) => initPlan(file, Number(o.slides), Number(o.seconds), o.brief));
  cmd.command('validate <plan>').description('Check required fields and the time budget locally').action(file => {
    const { copy, ...timing } = checkPlan(file);
    console.log(json({ slides: copy.length, ...timing }));
  });
  cmd.command('prepare <dir>').requiredOption('--plan <file>').requiredOption('--evidence <file>')
    .description('Prepare isolated cold and editorial reviews before design')
    .action((dir, o) => { console.log(json(preparePlan(dir, o.plan, o.evidence))); });
  cmd.command('render <dir>').requiredOption('--review <plan-directory>').requiredOption('--pdf <file>')
    .description('Prepare a review of every slide in an exported PDF')
    .action((dir, o) => { console.log(json(prepareRender(dir, o.review, o.pdf))); });
  for (const task of ['send', 'check']) {
    const send = task === 'send';
    const action = cmd.command(task + ' <dir>').description(send ?
      'Send only missing reviews to both providers' : 'Check all reports and file hashes offline');
    if (send) action.option('--approved', 'Confirm inspection and permission to share both packets');
    action.action((dir, o) => {
      if (send && !o.approved) throw Error('Inspect blind files and confirm sharing with --approved');
      const result = reviewDeck(dir, send);
      console.log(json(result));
      if (result.issues) process.exitCode = 2;
      else if (result.reports.some(r => r.cleanup?.action === 'archive')) process.exitCode = 3;
    });
  }
}
