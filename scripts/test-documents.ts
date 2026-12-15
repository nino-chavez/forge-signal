import { auditEditorial } from '../src/documents/editorial.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, mkdtempSync, rmSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { plan, parseDocument, profiles, evidenceWarnings } from '../src/documents/profiles.js';
import { render } from '../src/documents/render.js';
import {
  organization,
  organizationPlan,
  checkOrganization,
  organizations,
  resolveVersioned,
} from '../src/documents/routing.js';

const require = createRequire(import.meta.url);
const comparison = [
  '| Criterion | North | South |',
  '|---|---|---|',
  '| Cost | [Public price](https://example.org/price) | Open. Request a quote. |',
].join('\n');

function draft(key: string) {
  if (key === 'functional-specification') return plan(key).template
    .replace('[Title]', 'A & B')
    .replace('[Actor, goal and trigger]', 'Members reserve a book when a copy is available.')
    .replace('[Included behavior and boundaries]', 'Reservations cover physical copies at this branch.')
    .replace('[Actor, condition and observable result.]', 'A member can reserve one available copy.')
    .replace('[Decision name]', '[Library policy]')
    .replace('[Worked example and assumptions]', 'One member requests the last copy.')
    .replace('[initial state]', 'one copy').replaceAll('[action]', 'a member reserves it')
    .replace('[observable result]', 'availability falls to zero')
    .replace('[changed condition]', 'zero copies')
    .replace('[different observable result]', 'the member sees the waiting list');
  return plan(key)
    .template.replace('[Title]', 'A & B')
    .replace('[Requester and question]', 'Operations asked how the two services compare for record recovery.')
    .replace(
      '[Requester, problem, stakes and decision]',
      'Operations needs a supplier to recover missing records before the next audit.',
    )
    .replaceAll('[Takeaway]', 'Review **both** choices.')
    .replaceAll('[Draft]', 'The team will confirm the scope.')
    .replace(
      '## How to decide\n\nThe team will confirm the scope.',
      '## How to decide\n\nIf only one qualifies, recommend it. If both qualify, choose the lower total. If neither qualifies, defer. If evidence remains open, request it.',
    )
    .replace('[Comparison]', comparison)
    .replace(
      '[Risk register]',
      '| Risk | Impact | Mitigation | Owner | Checkpoint |\n|---|---|---|---|---|\n| If costs rise | Less budget | Request cap | Buyer | Before signing |',
    );
}

for (const key of Object.keys(profiles)) {
  test(key + ' uses a real guide and the same sections in print and HTML', async () => {
    const spec = plan(key);
    assert.ok(existsSync(spec.voice) && existsSync(spec.audit));
    const source = draft(key);
    assert.deepEqual(auditEditorial(source, 'md', key).findings, []);
    const { pdf, html } = await render(source);
    assert.deepEqual(auditEditorial(html, 'html', key).findings, []);
    const pages = parseDocument(source).pages;
    assert.equal(html.match(/<article>/g)?.length, pages.length);
    assert.equal(pdf.toString('latin1').match(/\/Type \/Page\b/g)?.length, pages.length);
    assert.match(html, /A &amp; B/);
    assert.match(html, /data:font\/woff/);
    if (key === 'vendor-selection') {
      assert.equal(spec.voice, 'docs/voice/internal-strategy-voice.md');
      assert.match(html, /href="https:\/\/example.org\/price"/);
      assert.match(pdf.toString('latin1'), /example.org\/price/);
    }
  });
}

const vendor = draft('vendor-selection');
test('reject incomplete sections, unsourced comparisons and unsafe markup', () => {
  assert.throws(() => plan('constructor'));
  assert.throws(() => parseDocument(plan('adr').template), /placeholders/);
  assert.throws(() => parseDocument(vendor.replace('Next steps', 'Other')), /headings/);
  assert.throws(() => parseDocument(vendor.replace(comparison, '')), /vendor columns/);
  assert.throws(() => parseDocument(vendor.replace('https:', 'javascript:')), /HTTP/);
  assert.throws(() => parseDocument(vendor + '\n<script>bad()</script>'), /unsupported/i);
});
test('reject oversized pages and unbreakable labels', async () => {
  await assert.rejects(render(vendor + 'word '.repeat(900)), /budget/);
  await assert.rejects(render(vendor + 'x'.repeat(240)), /Shorten/);
});

test('brand tokens require explicit files and readable contrast', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'forge-kit-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, 'kit.json');
  const kit = (hex: string) =>
    writeFileSync(
      path,
      JSON.stringify({
        colors: { primary: { hex } },
        typography: { body: { family: 'Sample' }, display: { family: 'Sample' } },
      }),
    );
  kit('#eeeeee');
  await assert.rejects(render(vendor, path), /contrast/);
  kit('#004455');
  await assert.rejects(render(vendor, path), /Sample-400/);
  mkdirSync(join(root, 'fonts'));
  for (const weight of [400, 700]) {
    copyFileSync(
      require.resolve('@fontsource/source-sans-3/files/source-sans-3-latin-' + weight + '-normal.woff'),
      join(root, 'fonts', 'Sample-' + weight + '.woff'),
    );
  }
  assert.match((await render(vendor, path)).html, /#004455/);
});

test('issuer routing takes priority over generic style and detects CSS drift', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'forge-route-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const rule = {
    name: 'Example Studio',
    root,
    skill: 'skill.md',
    template: 'template.html',
    stylesheet: join(root, 'print.css'),
    anchors: ['cover'],
    sectionIds: { 'vendor-selection': ['summary', 'evidence'] },
    sections: { 'vendor-selection': ['Scope', 'Evidence'] },
    delivery: 'HTML',
  };
  writeFileSync(rule.stylesheet, 'body{}');
  const path = join(root, 'rules.json');
  writeFileSync(path, JSON.stringify([rule]));
  const rules = organizations(path);
  assert.deepEqual(organization(rules, [join(root, 'work')]), rule);
  assert.equal(organization(rules, [root + '-other']), undefined);
  assert.deepEqual(organization(rules, [], 'Example Studio'), rule);
  assert.throws(() => organization(rules, [], '', 'unknown'));
  const result = organizationPlan('vendor-selection', rule);
  assert.equal(result.layout, 'organization-html');
  assert.deepEqual(result.sections, ['Scope', 'Evidence']);
  const output = join(root, 'out');
  mkdirSync(output);
  const html = '<link rel="stylesheet" href="print.css"><section class="cover">Example Studio</section>';
  const doc = join(output, 'sample.html');
  copyFileSync(rule.stylesheet, join(output, 'print.css'));
  checkOrganization(html, doc, rule);
  assert.throws(() => checkOrganization(html, doc, rule, 'vendor-selection'), /misplaced/);
  checkOrganization(
    html + '<h1 id="summary">Summary</h1><h1 id="evidence">Evidence</h1>',
    doc,
    rule,
    'vendor-selection',
  );
  assert.throws(() => checkOrganization('<!--' + html + '-->', doc, rule), /landmarks/);
  assert.throws(() => checkOrganization('Example Studio', doc, rule), /landmarks/);
  writeFileSync(join(output, 'print.css'), 'changed');
  assert.throws(() => checkOrganization(html, doc, rule), /differs/);
});

test('a * version segment resolves to the highest installed version', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'forge-version-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const version of ['0.3.7', '0.10.0', '0.9.2', '.tmp']) {
    mkdirSync(join(root, version, 'kit'), { recursive: true });
    writeFileSync(join(root, version, 'kit', 'print.css'), version);
  }
  mkdirSync(join(root, '1.0.0'));
  assert.equal(
    resolveVersioned(join(root, '*', 'kit', 'print.css')),
    join(root, '0.10.0', 'kit', 'print.css'),
  );
  assert.equal(
    resolveVersioned(join(root, '0.3.7', 'kit', 'print.css')),
    join(root, '0.3.7', 'kit', 'print.css'),
  );
  assert.throws(() => resolveVersioned(join(root, '*', 'kit', 'missing.css')), /No installed version/);
  const path = join(root, 'rules.json');
  const glob = join(root, '*', 'kit', 'print.css');
  writeFileSync(
    path,
    JSON.stringify([
      {
        name: 'V',
        root,
        skill: glob,
        template: glob,
        stylesheet: glob,
        anchors: [],
        sections: {},
        delivery: '',
      },
    ]),
  );
  assert.equal(organizations(path)[0].stylesheet, join(root, '0.10.0', 'kit', 'print.css'));
});

test('review broad capability claims without treating missing evidence as a failure', () => {
  assert.equal(evidenceWarnings('<p>Neither <b>vendor</b> offers this integration.</p>').length, 1);
  assert.deepEqual(
    evidenceWarnings('Neither tool has been run. Confirm the supported version with each vendor.'),
    [],
  );
});

function issues(source: string, format: 'md' | 'html' = 'md') {
  return auditEditorial(source, format, 'vendor-selection').findings.map((f) => f.rule);
}
test('one good link does not cover the other supplier or a failure', () => {
  const unverified = vendor.replace('Open. Request a quote.', 'Failed');
  assert.deepEqual(issues(unverified), ['evidence.cell', 'evidence.failure']);
  assert.deepEqual(
    issues(
      unverified.replace('Failed', 'Failed. Expected 3 records, observed 2. [Log](https://example.org/log)'),
    ),
    [],
  );
  assert.ok(
    issues(vendor.replace('Open. Request a quote.', 'Open. No integration.')).includes('evidence.cell'),
  );
  assert.ok(
    issues(vendor.replace('Open. Request a quote.', 'Open. Ask for a quote. No integration.')).includes(
      'evidence.mixed',
    ),
  );
});
test('numbered references must resolve to a named source, not a random list', () => {
  const body = vendor.replace('[Public price](https://example.org/price)', 'Documented [1]');
  const list = '\n\n1. [Offer](https://example.org/offer)';
  assert.ok(issues(body + list).includes('evidence.reference'));
  assert.deepEqual(issues(body + '\n\n## Sources' + list), []);
  assert.ok(
    issues(body + '\n\n## Sources' + list.replace('https://', 'javascript:')).includes('evidence.reference'),
  );
  assert.ok(issues(body.replace('[1]', '[1, 2]') + '\n\n## Sources' + list).includes('evidence.reference'));
});
test('comparisons flag mixed periods, currencies, blank and duplicate columns', () => {
  const priced = vendor
    .replace('Public price', '$30/month')
    .replace('Open. Request a quote.', '[€400/year](https://example.org/price)');
  assert.deepEqual(issues(priced), ['comparison.currency', 'comparison.units']);
  assert.ok(issues(vendor.replace('South', 'North')).includes('comparison.columns'));
  assert.ok(issues(vendor.replace('Open. Request a quote.', '')).includes('table.incomplete'));
  assert.ok(issues(vendor + '\n\n' + comparison).includes('comparison.duplicate'));
});
test('missing risk fields block release and unverified events prompt review', () => {
  for (const field of ['Impact', 'Mitigation', 'Owner', 'Checkpoint'])
    assert.ok(issues(vendor.replace(field, 'Other')).includes('risk.' + field.toLowerCase()));
  assert.ok(issues(vendor.replace('If costs rise', 'Costs will rise')).includes('risk.condition'));
  assert.ok(issues(vendor.replace('If costs rise', 'Observed cost increase')).includes('risk.observation'));
  assert.ok(issues(vendor.replace('Buyer', 'To assign')).includes('table.incomplete'));
});
test('protected examples and markup stay outside the writing scan', () => {
  const check = (s: string) => auditEditorial(s, 'html', 'adr').findings.map((f) => f.rule);
  assert.deepEqual(
    check(
      '<style>a{color:red;}</style><p><code>x;y</code> and <q>their; words</q> &amp; text.</p><p hidden>bad; text</p>',
    ),
    [],
  );
  assert.deepEqual(check('<p>Clearly; <strong>neither</strong> vendor offers this.</p>'), [
    'writing.punctuation',
    'evidence.scope',
  ]);
  assert.deepEqual(check('<script>alert(1)</script>'), ['document.empty']);
});

test('the cover and first paragraph must frame the decision before advice', () => {
  const old =
    '<p class="cover__eyebrow">Internal decision</p><p class="cover__standfirst">We recommend a test.</p><h1>How to read this document</h1><p>Both support it [2, 4].</p>';
  const found = issues(old, 'html');
  for (const id of ['opening.context', 'opening.navigation', 'evidence.prose']) assert.ok(found.includes(id));
  assert.ok(
    issues(vendor.replace('Operations needs', 'Pick Cedar. Operations needs')).includes('opening.context'),
  );
  assert.ok(issues(vendor + '\n\nThe guide [1] confirms this.').includes('evidence.prose'));
  assert.deepEqual(
    issues(vendor + '\n\nSee the [recovery guide](https://example.org/guide) and sample `items[1]`.'),
    [],
  );
});

test('supplier outcomes need actions even when evidence is open', () => {
  for (const [id, part] of [
    ['one', 'recommend it'],
    ['both', 'choose the lower total'],
    ['neither', 'defer'],
    ['open', 'request it'],
  ]) {
    assert.ok(issues(vendor.replace(part, '...')).includes('decision.' + id), id);
  }
});
test('attribution, conflicts and redundant copy require review', () => {
  const run = (s: string) => issues(vendor + '\n\n' + s);
  assert.ok(run("The client's stated preference is Cedar.").includes('evidence.attribution'));
  assert.ok(run('Our partnership can break a tie.').includes('decision.conflict'));
  assert.deepEqual(run('Partner status cannot break a tie. Compare contracted support hours for both.'), []);
  const body =
    'This example has enough words to be a real paragraph that a busy reader should only have to read once.';
  assert.ok(run(body + '\n\n' + body).includes('economy.repeat'));
  assert.ok(run('word '.repeat(1801)).includes('economy.length'));
});

test('alternative wording and anonymous source checks', () => {
  assert.deepEqual(
    issues(
      vendor.replace(
        'If only one qualifies, recommend it.',
        'Recommend the only supplier that meets the requirements.',
      ),
    ),
    [],
  );
  assert.ok(
    issues(vendor.replace('If evidence remains open, request it.', 'Ask for an open seat.')).includes(
      'decision.open',
    ),
  );
  assert.ok(
    issues(vendor + '\n\nNobody on the research team has tried this product.').includes(
      'evidence.attribution',
    ),
  );
});

test('absence of supplied results cannot establish a universal negative', () => {
  for (const assertion of [
    'No one has yet demonstrated the export.',
    'We have not tested either application.',
    'No independent test results or working installations exist for this project.',
  ])
    assert.equal(evidenceWarnings(assertion).length, 1);
  assert.deepEqual(
    evidenceWarnings('The supplied packet contains no test results. Ask for the pilot log.'),
    [],
  );
  assert.ok(
    issues('<table><caption>No working integration exists.</caption></table>', 'html').includes(
      'evidence.scope',
    ),
  );
});

test('initial comparisons retain evidence and neutrality without implying procurement', () => {
  const base = draft('vendor-comparison');
  const run = (s: string) =>
    auditEditorial(s, 'md', 'vendor-comparison').findings.map(f => f.rule);
  assert.deepEqual(run(base), []);
  assert.ok(run(base.replace(comparison, '')).includes('comparison.missing'));
  assert.ok(run(base.replace('Open. Request a quote.', 'Not supported')).includes('evidence.cell'));
  assert.ok(run(base + '\n\nOur partnership can break a tie.').includes('decision.conflict'));
  assert.ok(run(base + '\n\nWe have no experience.').includes('evidence.attribution'));
  const drift = run(base + '\n\nAn offer qualifies if it passes every required check and fits the first-year budget.');
  for (const cue of ['scope.purchase', 'scope.commitment', 'writing.specificity'])
    assert.ok(drift.includes(cue), cue);
  assert.deepEqual(run(base + '\n\nWho sets the budget? For example, a pilot could measure sales.'), []);
});

test('flag context dependencies in links, captions and tables without scanning protected code', () => {
  const run = (s: string) => auditEditorial(s, 'html', 'adr').findings.map(f => f.rule);
  assert.ok(run('<p><a href="https://team.slack.com/archives/C123/p123">Request</a></p>').includes('source.chat'));
  assert.ok(run('<p>https://slack.com/app_redirect?channel=C123</p>').includes('source.chat'));
  assert.ok(run('<p><a href="/docs">here</a></p>').includes('source.label'));
  assert.ok(run('<figure><figcaption>As discussed, use it.</figcaption></figure>').includes('reader.context'));
  assert.ok(run('<table><tr><td>The approved budget is $100.</td></tr></table>').includes('scope.commitment'));
  assert.deepEqual(run('<p><code>As discussed</code> <a href="https://example.org">Recovery guide</a></p>'), []);
});

test('comparison depth flags excessive research and long cells while preserving short assessments', () => {
  const base = draft('vendor-comparison');
  const run = (s: string) => auditEditorial(s, 'md', 'vendor-comparison');
  assert.equal(run(base).density.tables, 1);
  assert.ok(run(base + '\n\n' + 'word '.repeat(701)).findings.some(f => f.rule === 'depth.length'));
  assert.ok(run(base + '\n\n' + comparison).findings.some(f => f.rule === 'depth.tables'));
  const extra = ['A','B','C','D'].map(x => '| ' + x + ' | Open. Ask for help. | Open. Ask for help. |').join('\n');
  assert.ok(run(base.replace(comparison, comparison + '\n' + extra)).findings.some(f => f.rule === 'depth.criteria'));
  assert.ok(run(base.replace('Public price', 'word '.repeat(46))).findings.some(f => f.rule === 'density.cell'));
});

test('functional specifications keep evidence, tests and decisions attached to the correct rule', () => {
  const profile = 'functional-specification';
  const src = draft(profile);
  const audit = (s: string) => auditEditorial(s, 'md', profile);
  const has = (s: string, rule: string) => assert.ok(audit(s).findings.some(f => f.rule === 'spec.' + rule), rule);
  has(plan(profile).template, 'placeholder');
  has('No requirements', 'rules');
  has(src + '\nFR-1 · Open. Which formats?', 'duplicate');
  has(src.replace('Test FR-1', 'Test FR-2'), 'orphan');
  has(src.replace('Test FR-1', 'Test FR-2'), 'test');
  has(src.replace('Exception FR-1', 'Example FR-1'), 'exception');
  has(src.replace('availability falls to zero','it works'), 'outcome');
  has(src.replace('example.org', 'team.slack.com'), 'source');
  has(src.replace('example.org', 'invalid host') + '\n[Unrelated](https://other.example.org)', 'source');
  has(src.replace('Confirmed', 'Proposed'), 'conditional');
  has(src.replace('Confirmed', 'Proposed'), 'decision');
  assert.deepEqual(audit(src.replace('Confirmed', 'Proposed').replaceAll('Given', 'If approved, given') +
    '\nDecision FR-1. Should members reserve the last copy? Ask the librarian before testing.').findings, []);
  assert.deepEqual(audit(src + '\nFR-2 · Open. Can visitors reserve?\n\nDecision FR-2. Which visitor policy applies? Confirm before testing.').findings, []);
  const legacy = audit('## C1 · Select books\n\nCollect the lists.\n\nC1. Ask whether visitors qualify.');
  const adjacent = audit('## C2 · Select books\n\nProposed. Reserve a copy.');
  assert.equal(adjacent.trace?.[0].status, 'proposed');
  const prose = audit('## C1 · Choose a rule\n\nProposed. Allow reservations.\n\n## Expected results if staff approve C1\n\nResolve this separately from C1.\n\nC1 and A1. Ask the librarian.');
  assert.equal(prose.errors, 0);
  assert.equal(prose.verdict, 'review');
  assert.equal(prose.trace?.[0].tests, 0);
  assert.equal(prose.trace?.[0].references.length, 3);
  assert.match(prose.findings.find(f => f.rule === 'spec.decision')!.message, /Ask the librarian/);
  assert.equal(legacy.errors, 0);
  assert.equal(legacy.trace?.length, 1);
  assert.equal(legacy.verdict, 'review');
});
