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
} from '../src/documents/routing.js';

const require = createRequire(import.meta.url);
const comparison = [
  '| Criterion | North | South |',
  '|---|---|---|',
  '| Cost | [Public price](https://example.org/price) | Quote requested |',
].join('\n');

function draft(key: string) {
  return plan(key)
    .template.replace('[Title]', 'A & B')
    .replaceAll('[Takeaway]', 'Review **both** choices.')
    .replaceAll('[Draft]', 'The team will confirm the scope.')
    .replace('[Comparison]', comparison);
}

for (const key of Object.keys(profiles)) {
  test(key + ' uses a real guide and the same sections in print and HTML', async () => {
    const spec = plan(key);
    assert.ok(existsSync(spec.voice) && existsSync(spec.audit));
    const source = draft(key);
    const { pdf, html } = await render(source);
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
  assert.throws(() => parseDocument(vendor.replace(comparison, '')), /source links/);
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

test('review broad capability claims without treating missing evidence as a failure', () => {
  assert.equal(evidenceWarnings('<p>Neither <b>vendor</b> offers this integration.</p>').length, 1);
  assert.deepEqual(evidenceWarnings('Neither tool has been run. Confirm the supported version with each vendor.'), []);
});
