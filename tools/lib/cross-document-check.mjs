#!/usr/bin/env node
/**
 * cross-document-check.mjs — read a package of documents as one set.
 *
 * Each document can pass its own review while the set disagrees: the SOW says
 * one fee and the plan another, a phase is renamed in one file only, a link
 * points at a section that moved. This tool checks what the set declares in a
 * document-set.json and leaves the rest to a judged reviewer from a different
 * model family (`--brief` prints that reviewer's prompt).
 *
 * Mechanical checks:
 *   XD-FACT <name> [key]   BLOCK  a declared fact has more than one value across
 *                                 the set, differs from `expected`, or is missing
 *                                 from a document listed in `required_in`
 *                          (WARN when a keyed fact, such as one phase's weeks,
 *                          appears in some documents and not others)
 *   XD-TERM <variant>      WARN   a retired or banned variant of a declared term
 *   XD-LINK <file#anchor>  BLOCK  a relative link from one document to another
 *                                 file or heading in the set does not resolve
 *
 * A fact finding's key names the values in conflict (`XD-FACT total fee =
 * 120,000 / 125,000`), so a decision covers that conflict only; a new value is
 * a new finding at full severity.
 *
 * Every finding is decided in the set's log (default cross-document-review.md
 * beside the set file), one table row per finding:
 *   | Finding | State | Rationale |
 * States: open, scoped-in, deferred, wontfix. deferred or wontfix with a
 * rationale drops the finding to INFO; scoped-in with the finding still present
 * stays at full severity and says so; an open `XD-JUDGED ...` row BLOCKs.
 *
 * Dependency-free and offline. No model is called.
 */
import { promises as fs, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const STATES = ['open', 'scoped-in', 'deferred', 'wontfix'];
const DEFAULT_LOG = 'cross-document-review.md';

async function read(p) { try { return await fs.readFile(p, 'utf8'); } catch { return null; } }
const norm = (v) => String(v).replace(/\s+/g, ' ').replace(/[–—]/g, '-').trim().toLowerCase();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Strip fenced code so examples in code blocks are not read as claims. */
function proseLines(text) {
  let fence = null; // the opening fence's character and length
  return text.split(/\r?\n/).map((line) => {
    const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (!fence && m) { fence = { ch: m[1][0], len: m[1].length }; return ''; }
    if (fence) {
      // CommonMark: closed by the same character, at least as long, no info string.
      if (m && m[1][0] === fence.ch && m[1].length >= fence.len && !m[2].trim()) fence = null;
      return '';
    }
    return line;
  });
}

/** Heading anchors as GitHub makes them: a repeated heading gets -1, -2... */
function headingAnchors(lines) {
  const seen = new Map();
  const out = new Set();
  for (const l of lines) {
    const h = /^ {0,3}#{1,6}\s+(.*?)\s*#*\s*$/.exec(l)?.[1];
    if (!h) continue;
    const base = slug(h);
    const n = seen.get(base) ?? 0;
    out.add(n ? `${base}-${n}` : base);
    seen.set(base, n + 1);
  }
  return out;
}

/** GitHub-style heading slug. */
export function slug(heading) {
  return heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
}

export function parseLog(text) {
  const rows = [];
  if (!text) return rows;
  for (const [i, line] of text.split(/\r?\n/).entries()) {
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length >= 2 && /^XD-[A-Z]+/.test(cells[0])) rows.push({ key: cells[0], state: cells[1], rationale: cells[2] || '', line: i + 1 });
  }
  return rows;
}

export async function loadSet(setPath) {
  const raw = await read(setPath);
  if (raw === null) throw new Error(`document set not found: ${setPath}`);
  const set = JSON.parse(raw);
  if (!Array.isArray(set.documents) || set.documents.length < 2) throw new Error('document-set.json needs "documents" with at least two paths');
  return { ...set, dir: path.dirname(path.resolve(setPath)) };
}

export async function check(set) {
  const raw = [];
  const docs = [];
  for (const rel of set.documents) {
    const text = await read(path.resolve(set.dir, rel));
    if (text === null) { raw.push({ key: `XD-LINK ${rel}`, severity: 'BLOCK', location: 'document-set.json', message: `listed document ${rel} does not exist.` }); continue; }
    docs.push({ rel, lines: proseLines(text) });
  }

  // Facts: every match of `pattern` yields a value (named group `value`, else
  // group 1) and an optional key (named group `key`), so one pattern can carry
  // several facts, such as each phase's week range.
  const matches = {};
  for (const fact of set.facts ?? []) {
    const re = new RegExp(fact.pattern, `g${fact.flags ?? ''}`.replace(/(.)(?=.*\1)/g, ''));
    const byKey = new Map();
    const seenIn = new Set();
    for (const doc of docs) {
      for (const [i, line] of doc.lines.entries()) {
        for (const m of line.matchAll(re)) {
          const value = m.groups?.value ?? m[1] ?? m[0];
          const key = m.groups?.key ? norm(m.groups.key) : '';
          if (!byKey.has(key)) byKey.set(key, []);
          byKey.get(key).push({ value: value.trim(), n: norm(value), at: `${doc.rel}:${i + 1}`, doc: doc.rel });
          seenIn.add(doc.rel);
        }
      }
    }
    matches[fact.name] = [...byKey.values()].reduce((n, hits) => n + hits.length, 0);
    if (!matches[fact.name]) raw.push({ key: `XD-FACT ${fact.name} unmatched`, severity: 'WARN', location: 'document-set.json', message: `"${fact.name}" matches nothing in any document, so it checks nothing. Fix the pattern or remove the fact.` });
    const pinned = new Map(fact.expected && typeof fact.expected === 'object' ? Object.entries(fact.expected).map(([k, v]) => [norm(k), v]) : []);
    for (const k of pinned.keys()) if (!byKey.has(k)) raw.push({ key: `XD-FACT ${fact.name} ${k} unmatched`, severity: 'WARN', location: 'document-set.json', message: `"${fact.name}" pins a value for "${k}", but no document states it. Renamed or dropped?` });
    for (const [key, hits] of byKey) {
      const label = `${fact.name}${key ? ` ${key}` : ''}`;
      const distinct = [...new Set(hits.map((h) => h.n))];
      const expected = fact.expected === undefined ? null : typeof fact.expected === 'object' ? pinned.get(key) ?? null : fact.expected;
      const list = hits.map((h) => `${h.value} (${h.at})`).join('; ');
      const docsWithKey = new Set(hits.map((h) => h.doc));
      if (key && docsWithKey.size < seenIn.size) {
        const absent = [...seenIn].filter((d) => !docsWithKey.has(d));
        raw.push({ key: `XD-FACT ${label} only-in-some`, severity: 'WARN', location: hits[0].at, message: `"${label}" appears in ${[...docsWithKey].join(', ')} but not in ${absent.join(', ')}, which state other "${fact.name}" values. Renamed or dropped there?` });
      }
      const values = [...new Set(hits.map((h) => h.value))].sort().join(' / ');
      if (distinct.length > 1) raw.push({ key: `XD-FACT ${label} = ${values}`, severity: 'BLOCK', location: hits[0].at, message: `"${label}" has ${distinct.length} values across the set: ${list}.` });
      else if (expected != null && distinct[0] !== norm(expected)) raw.push({ key: `XD-FACT ${label} = ${values} (declared ${expected})`, severity: 'BLOCK', location: hits[0].at, message: `"${label}" reads ${hits[0].value} everywhere; the set declares ${expected}. Seen: ${list}.` });
    }
    for (const rel of fact.required_in ?? []) {
      if (!seenIn.has(rel)) raw.push({ key: `XD-FACT ${fact.name} missing ${rel}`, severity: 'BLOCK', location: rel, message: `"${fact.name}" is required in ${rel} but its pattern matches nothing there.` });
    }
  }

  // Terms: the declared word, and the variants that should not appear.
  for (const term of set.terms ?? []) {
    for (const variant of term.not ?? []) {
      const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(variant)}(?![\\p{L}\\p{N}])`, term.case_sensitive ? 'gu' : 'giu');
      for (const doc of docs) {
        for (const [i, line] of doc.lines.entries()) {
          if (re.test(line)) raw.push({ key: `XD-TERM ${variant} ${doc.rel}:${i + 1}`, severity: 'WARN', location: `${doc.rel}:${i + 1}`, message: `uses "${variant}"; the set's term is "${term.use}".` });
          re.lastIndex = 0;
        }
      }
    }
  }

  // Links between documents in the set, and to headings inside them.
  const anchors = new Map(docs.map((doc) => [path.resolve(set.dir, doc.rel), headingAnchors(doc.lines)]));
  for (const doc of docs) {
    for (const [i, line] of doc.lines.entries()) {
      for (const m of line.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
        const target = m[1];
        if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('/')) continue;
        const [file, anchor] = target.split('#');
        let decoded = file;
        try { decoded = decodeURIComponent(file); } catch { /* a stray % is kept as written */ }
        const full = file ? path.resolve(path.dirname(path.resolve(set.dir, doc.rel)), decoded) : path.resolve(set.dir, doc.rel);
        if (!/\.md$/i.test(full)) continue;
        let heads = anchors.get(full);
        if (!heads) {
          const text = await read(full);
          if (text === null) { raw.push({ key: `XD-LINK ${target}`, severity: 'BLOCK', location: `${doc.rel}:${i + 1}`, message: `links to ${target}, which does not exist.` }); continue; }
          heads = headingAnchors(proseLines(text));
          anchors.set(full, heads);
        }
        if (anchor && !heads.has(anchor.toLowerCase())) raw.push({ key: `XD-LINK ${target}`, severity: 'BLOCK', location: `${doc.rel}:${i + 1}`, message: `links to #${anchor} in ${file || doc.rel}, and no heading there has that anchor.` });
      }
    }
  }

  // Apply the disposition log.
  const logRel = set.log ?? DEFAULT_LOG;
  const logText = await read(path.resolve(set.dir, logRel));
  const log = parseLog(logText);
  const logged = new Map(log.map((row) => [row.key, row]));
  const findings = [];
  for (const row of log) {
    const at = `${logRel}:${row.line}`;
    if (!STATES.includes(row.state)) findings.push({ severity: 'BLOCK', location: at, message: `LOG_STATE_UNKNOWN — "${row.state}" for ${row.key}; use one of ${STATES.join(', ')}.` });
    else if (row.state !== 'open' && !row.rationale) findings.push({ severity: 'BLOCK', location: at, message: `LOG_RATIONALE_MISSING — ${row.key} is ${row.state} with no rationale.` });
    else if (row.key.startsWith('XD-JUDGED') && row.state === 'open') findings.push({ severity: 'BLOCK', location: at, message: `JUDGED_OPEN — ${row.key}: ${row.rationale || '(no text)'}` });
  }
  const seen = new Set();
  for (const f of raw) {
    if (seen.has(f.key)) continue;
    seen.add(f.key);
    const row = logged.get(f.key);
    if (row && ['deferred', 'wontfix'].includes(row.state) && row.rationale) findings.push({ ...f, severity: 'INFO', message: `${f.key} — ${row.state}: ${row.rationale}` });
    else if (row && row.state === 'scoped-in') findings.push({ ...f, message: `${f.key} — logged scoped-in at ${logRel}:${row.line} but still present. ${f.message}` });
    else findings.push({ ...f, message: `${f.key} — ${f.message}` });
  }
  const status = findings.some((f) => f.severity === 'BLOCK') ? 'BLOCKED' : findings.some((f) => f.severity === 'WARN') ? 'WARN' : 'PASS';
  return { status, findings, matches, summary: `${docs.length} documents, ${(set.facts ?? []).length} facts, ${(set.terms ?? []).length} terms, ${log.length} log rows`, log: logText === null ? 'absent' : logRel };
}

/** The judged reviewer's prompt: what the mechanical pass cannot see. */
export function brief(set, result) {
  const docs = set.documents.map((d) => `- ${d}`).join('\n');
  const open = result.findings.filter((f) => f.severity !== 'INFO').map((f) => `- ${f.severity} ${f.location}: ${f.message}`).join('\n') || '- none';
  return `# Cross-document review: judged half

Read these documents together, as the recipient will:

${docs}

Use a different model family from the one that drafted them where you can.
A same-family reviewer tends to share the drafter's blind spots.

Raise a finding for each of the following, keyed \`XD-JUDGED <short-slug>\`:

1. **Terminology.** The same thing goes by different names, or one name means two things.
2. **Assumptions.** One document assumes what another rules out: a dependency, a date, who supplies what, what is in scope.
3. **Commitments.** A promise in one document has no owner, phase or cost in the others.
4. **Scope.** The documents disagree about what is included, or one quietly adds or drops work.

For each finding, quote both passages with file and line. Name the smallest
fix and which document should change. Do not rewrite the documents.

Record each finding as a row in \`${set.log ?? DEFAULT_LOG}\`:

| Finding | State | Rationale |
|---|---|---|
| XD-JUDGED fee-basis | open | SOW says time and materials; plan section 4 says fixed fee |

States: open, scoped-in (fixed; name the change), deferred (name where the
question is tracked), wontfix (give the reason).

Mechanical findings already raised (do not repeat them):

${open}
`;
}

async function selftest() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'xdoc-'));
  const results = [];
  const t = (name, ok) => results.push({ name, ok: !!ok });
  const has = (r, prefix, severity) => r.findings.some((f) => f.message.startsWith(prefix) && (!severity || f.severity === severity));
  const sow = ['# Statement of work', 'Total estimated fee of $120,000.', '| Phase | Weeks |', '|---|---|', '| Discovery | Weeks 1-2 |', '| Build | Weeks 3-8 |', 'See the [plan](plan.md#timeline).'];
  const plan = ['# Delivery plan', '## Timeline', '#### Phase 1: Discovery (Weeks 1-2)', '#### Phase 2: Build (Weeks 3-8)', '| **Total** | **$120,000** |', '```', 'Example: $999,999 in a code block is not a claim.', '```'];
  const set = {
    documents: ['sow.md', 'plan.md'],
    facts: [
      { name: 'total fee', pattern: '\\$(?<value>\\d{1,3}(?:,\\d{3})+)', required_in: ['sow.md', 'plan.md'] },
      { name: 'phase weeks', pattern: '(?<key>Discovery|Build)\\W+(?:\\(|\\|\\s*)?(?<value>Weeks \\d+-\\d+)' },
    ],
    terms: [{ use: 'Build', not: ['Construction'] }],
  };
  const run = async (files, extra = {}, log) => {
    for (const f of ['sow.md', 'plan.md', 'cross-document-review.md']) rmSync(path.join(dir, f), { force: true });
    for (const [name, lines] of Object.entries(files)) writeFileSync(path.join(dir, name), lines.join('\n'));
    if (log) writeFileSync(path.join(dir, 'cross-document-review.md'), `| Finding | State | Rationale |\n|---|---|---|\n${log}`);
    return check({ ...set, ...extra, dir });
  };
  try {
    const clean = await run({ 'sow.md': sow, 'plan.md': plan });
    t('agreeing set passes', clean.status === 'PASS');
    t('a figure in a code block is not read', !has(clean, 'XD-FACT total fee'));
    const fee = await run({ 'sow.md': sow, 'plan.md': plan.map((l) => l.replace('$120,000', '$125,000')) });
    t('two fees across the set block', has(fee, 'XD-FACT total fee', 'BLOCK'));
    t('expected value is enforced', has(await run({ 'sow.md': sow, 'plan.md': plan }, { facts: [{ ...set.facts[0], expected: '$130,000'.slice(1) }] }), 'XD-FACT total fee', 'BLOCK'));
    t('a required fact missing from one document blocks', has(await run({ 'sow.md': sow, 'plan.md': plan.filter((l) => !l.includes('Total')) }), 'XD-FACT total fee missing plan.md', 'BLOCK'));
    const weeks = await run({ 'sow.md': sow, 'plan.md': plan.map((l) => l.replace('Build (Weeks 3-8)', 'Build (Weeks 3-9)')) });
    t('keyed fact: one phase disagreeing blocks only that phase', has(weeks, 'XD-FACT phase weeks build', 'BLOCK') && !has(weeks, 'XD-FACT phase weeks discovery'));
    const renamed = await run({ 'sow.md': sow, 'plan.md': plan.map((l) => l.replace('Phase 2: Build (Weeks 3-8)', 'Phase 2: Construction (Weeks 3-9)')) });
    t('a keyed fact stated in one document only warns', has(renamed, 'XD-FACT phase weeks build only-in-some', 'WARN'));
    t('a retired term warns', has(await run({ 'sow.md': sow, 'plan.md': plan.map((l) => l.replace('Phase 2: Build', 'Phase 2: Construction (Build)')) }), 'XD-TERM Construction', 'WARN'));
    t('a broken anchor blocks', has(await run({ 'sow.md': sow.map((l) => l.replace('#timeline', '#schedule')), 'plan.md': plan }), 'XD-LINK plan.md#schedule', 'BLOCK'));
    t('a missing file blocks', has(await run({ 'sow.md': sow.map((l) => l.replace('plan.md#timeline', 'budget.md')), 'plan.md': plan }), 'XD-LINK budget.md', 'BLOCK'));
    const deferred = await run({ 'sow.md': sow, 'plan.md': plan.map((l) => l.replace('$120,000', '$125,000')) }, {}, '| XD-FACT total fee = 120,000 / 125,000 | deferred | Change request CR-2 pending |\n');
    t('a deferred finding drops to INFO', has(deferred, 'XD-FACT total fee', 'INFO') && deferred.status === 'PASS');
    const scoped = await run({ 'sow.md': sow, 'plan.md': plan.map((l) => l.replace('$120,000', '$125,000')) }, {}, '| XD-FACT total fee = 120,000 / 125,000 | scoped-in | Plan corrected |\n');
    t('scoped-in but still present stays BLOCK and says so', scoped.findings.some((f) => f.severity === 'BLOCK' && f.message.startsWith('XD-FACT total fee = 120,000 / 125,000 — logged scoped-in')));
    const drift = await run({ 'sow.md': sow, 'plan.md': plan.map((l) => l.replace('$120,000', '$150,000')) }, {}, '| XD-FACT total fee = 120,000 / 125,000 | deferred | Change request CR-2 pending |\n');
    t('a deferred conflict does not hide a new value', has(drift, 'XD-FACT total fee = 120,000 / 150,000', 'BLOCK'));
    const pinnedFacts = [set.facts[0], { ...set.facts[1], expected: { Discovery: 'Weeks 9-9', Launch: 'Weeks 9-10' } }];
    const pin = await run({ 'sow.md': sow, 'plan.md': plan }, { facts: pinnedFacts });
    t('a pinned value keyed as written in the document is enforced', has(pin, 'XD-FACT phase weeks discovery = Weeks 1-2 (declared Weeks 9-9)', 'BLOCK'));
    t('a pinned key no document states warns', has(pin, 'XD-FACT phase weeks launch unmatched', 'WARN'));
    const stray = await run({ 'sow.md': [...sow, 'See [x](100%.md).'], 'plan.md': plan });
    t('a stray % in a link is reported, not a crash', has(stray, 'XD-LINK 100%.md', 'BLOCK'));
    const nested = await run({ 'sow.md': sow, 'plan.md': ['````md', '```', 'inner', '```', '````', ...plan.map((l) => l.replace('$120,000', '$125,000'))] });
    t('a longer fence holding a shorter one does not hide later prose', has(nested, 'XD-FACT total fee = 120,000 / 125,000', 'BLOCK'));
    const repeated = await run({ 'sow.md': [...sow, 'See [again](plan.md#timeline-1).'], 'plan.md': [...plan, '## Timeline'] });
    t('a repeated heading resolves as GitHub numbers it', !has(repeated, 'XD-LINK'));
    const bad = await run({ 'sow.md': sow, 'plan.md': plan }, {}, '| XD-FACT total fee = 1 / 2 | wontfix | |\n| XD-JUDGED fee-basis | open | T&M vs fixed |\n| XD-TERM x | maybe | y |\n');
    t('decided with no rationale blocks', has(bad, 'LOG_RATIONALE_MISSING', 'BLOCK'));
    t('an open judged finding blocks', has(bad, 'JUDGED_OPEN', 'BLOCK'));
    t('an unknown state blocks', has(bad, 'LOG_STATE_UNKNOWN', 'BLOCK'));
    t('a fact that matches nothing warns', has(await run({ 'sow.md': sow, 'plan.md': plan }, { facts: [{ name: 'deposit', pattern: 'Deposit: (?<value>\\d+)' }] }), 'XD-FACT deposit unmatched', 'WARN'));
    t('brief lists documents and open findings', /sow\.md/.test(brief({ ...set, dir }, fee)) && /XD-FACT total fee/.test(brief({ ...set, dir }, fee)));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`cross-document-check self-test: ${failed.length ? 'FAIL' : 'PASS'} (${results.length - failed.length}/${results.length}${failed.length ? `; failed: ${failed.map((r) => r.name).join('; ')}` : ''})`);
  if (failed.length) process.exitCode = 1;
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  if (process.argv.includes('--selftest') || process.argv.includes('--self-test')) await selftest();
  else {
    const setPath = arg('set');
    if (!setPath) {
      console.error('usage: cross-document-check.mjs --set=<document-set.json> [--json] [--brief] [--strict]  |  --selftest');
      process.exitCode = 2;
    } else {
      const set = await loadSet(setPath);
      const result = await check(set);
      if (process.argv.includes('--brief')) console.log(brief(set, result));
      else if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
      else {
        console.log(`cross-document-check: ${result.status} — ${result.summary}`);
        console.log(`  matches: ${Object.entries(result.matches).map(([k, n]) => `${k} ${n}`).join(', ') || 'no facts declared'}`);
        for (const f of result.findings) console.log(`  ${f.severity.padEnd(5)} ${f.location}  ${f.message}`);
      }
      if (result.status === 'BLOCKED' || (result.status === 'WARN' && process.argv.includes('--strict'))) process.exitCode = 1;
    }
  }
}
