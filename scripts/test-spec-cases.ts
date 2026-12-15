import assert from 'node:assert/strict';
import test from 'node:test';
import { caseExample, checkCases } from '../src/documents/spec-cases.js';
import { auditEditorial } from '../src/documents/editorial.js';

const profile = 'functional-specification';
const base = caseExample.rules[0];
function issues(changes: Record<string, unknown>) {
  const found: string[] = [];
  checkCases({ rules: [{ ...base, ...changes }] }, r => found.push(r));
  return found;
}
test('competing outcomes must differ under a controlled change', () => {
  const [a,b] = base.cases;
  assert.deepEqual(issues({}), []);
  assert.deepEqual(issues({ cases: [a, { ...b, alternative: ' 1 ENTRY ' }] }), ['case.indistinguishable']);
  assert.deepEqual(issues({ cases: [a, { ...b, inputs: { ...b.inputs, branches: 3 } }] }), ['case.change']);
  assert.deepEqual(issues({ cases: [a,b,{ ...a, expected: '2 entries' }] }), ['case.inconsistent']);
  assert.deepEqual(issues({ cases: [a,{ ...b, inputs: { blocked: false } }] }), ['case.fields']);
});
test('authority, sample scope, import verification and open choices', () => {
  assert.deepEqual(issues({ status: 'open', cases: undefined }), []);
  assert.deepEqual(issues({ status: 'confirmed' }), ['case.authority']);
  assert.deepEqual(issues({ conflict: true, question: '' }), ['case.conflict','case.question']);
  assert.deepEqual(issues({ sources: [] }), ['case.evidence']);
  assert.deepEqual(issues({ sources: [{ ...base.sources[0], kind: 'sample' }], import: {} }), ['case.limits','case.import']);
  assert.deepEqual(issues({ sources: [{ ...base.sources[0], kind: 'sample', limits: 'One branch only' }],
    import: { defaultMode: 'append', selectedMode: 'replace', access: 'staff', loadedRecord: 'one row', visibleResult: 'one title' } }), []);
  assert.throws(() => checkCases({ rules: [] }, () => {}));
});
test('match private cases to visible IDs and status without leaking notes', () => {
  const input = 'FR-1 · Confirmed. Show one entry.\n\nFR-2 · Open. How many branches?';
  const report = auditEditorial(input, 'md', profile, { rules: [base,base,{ ...base, id: 'FR-3' }] });
  for (const rule of ['case.duplicate','case.drift','case.orphan'])
    assert.ok(report.findings.some(f => f.rule === rule && f.severity === 'error'), rule);
  assert.deepEqual(report.caseReview?.outsideCaseFile, ['FR-2']);
  assert.ok(!JSON.stringify(report).includes(base.sources[0].ref));
  assert.throws(() => auditEditorial(input,'md','decision',caseExample), /requires functional/);
});
test('review ambiguous prose even without a case file', () => {
  const text = ['Ticket LIB-3 returns one entry.', 'The sample run proves delivery.', 'Results are yes, no, no.',
    'FR-1 · Confirmed. Show one entry.', 'Test FR-1. Given one title, when searching, then show one.',
    'Exception FR-1. Given one title, when searching, then show two.'].join('\n\n');
  const cues = (s: string) => auditEditorial(s,'md',profile).findings.map(f => f.rule);
  for (const r of ['implementation','sample','actors','conflictingCase']) assert.ok(cues(text).includes('spec.'+r),r);
  assert.ok(cues(text.replace('show two','show one')).includes('spec.repeatedCase'));
  assert.ok(cues('The update lists a default and a sample run.').includes('spec.sample'));
  assert.ok(!cues('The sample run does not prove delivery.').includes('spec.sample'));
  assert.ok(!cues('Ticket LIB-3 specifies one entry.').includes('spec.implementation'));
});
