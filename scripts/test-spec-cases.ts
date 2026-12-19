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

test('a decision must cover the tested condition, and only a decision can supply it', () => {
  const source = {kind:'decision',ref:'Loan policy §2',claim:'Deny the loan',condition:'card expired'};
  const rule = {status:'confirmed',sources:[source]};
  assert.deepEqual(issues(rule), ['case.condition']);
  assert.deepEqual(issues({...rule,testCondition:' CARD EXPIRED '}), []);
  assert.deepEqual(issues({...rule,sources:[source,{...source,kind:'draft',condition:'item reserved'}],
    testCondition:'item reserved'}), ['case.scope']);
  const report = auditEditorial('FR-1 · Confirmed. Deny the loan.','md',profile,
    {rules:[{...base,...rule,testCondition:'private trigger'}]});
  assert.ok(report.findings.some(f=>f.rule==='case.scope'));
  assert.ok(!JSON.stringify(report).includes('private trigger'));
});
test('missing import details cannot be hidden by dropping the import block or rule', () => {
  assert.deepEqual(issues({importRule:true}), ['case.import']);
  assert.deepEqual(issues({sources:[{...base.sources[0],claim:'Import library cards'}]}), ['case.import']);
  const input='FR-1 · Proposed. Reload books.\n\nTest FR-1. Given two rows, when we import the catalog, then show two books.\n\nFR-2 · Confirmed. Reserve books.\n\nFR-3 · Open. Which import runs?';
  const found=auditEditorial(input,'md',profile,caseExample).findings;
  assert.ok(found.some(f=>f.rule==='case.import' && f.location==='FR-1'));
  assert.deepEqual(found.filter(f=>f.rule==='case.uncovered').map(f=>f.location),['FR-2','FR-3']);
});
test('formatting alone does not differentiate observable results', () => {
  assert.deepEqual(issues({cases:base.cases.map(c=>({...c,alternative:'Result: '+c.expected+'.'}))}), ['case.indistinguishable']);
  assert.deepEqual(issues({import:{defaultMode:'one',selectedMode:'all',access:'staff',
    loadedRecord:'two rows',visibleResult:'Stored record: two rows'}}), ['case.import']);
});
test('requests for confirmation do not assert a successful rehearsal', () => {
  const flagged=(s:string)=>auditEditorial(s,'md',profile).findings.some(f=>f.rule==='spec.sample');
  assert.equal(flagged('The sample run covered one branch. Confirm whether the others can join.'),false);
  assert.equal(flagged('Confirm the dry run settings.'),false);
  assert.equal(flagged('The dry run confirms the rollout. Confirm whether all branches can join.'),true);
});
