// Private working notes. Only IDs and findings belong in reports or review packets.
export const caseExample = {
  rules: [{
    id: 'FR-1', status: 'proposed',
    sources: [
      { kind: 'ticket', ref: 'Library story 12, AC 2', claim: 'Each branch contributes a result.' },
      { kind: 'draft', ref: 'Search proposal 3', claim: 'Combine duplicate titles.' },
    ],
    question: 'Should a title shared by two branches appear once?',
    alternative: 'Keep both matching entries.',
    cases: [
      { inputs: { member: 'Pat', branches: 2, blocked: true }, expected: '0 entries', alternative: '0 entries' },
      { inputs: { member: 'Pat', branches: 2, blocked: false }, expected: '1 entry', alternative: '2 entries' },
    ],
  }],
};

type Issue = (rule: string, location: string, message: string, severity?: 'error' | 'review') => void;
type Trace = { id: string; status: string; importRule?: boolean };
type Obj = Record<string, unknown>;
const object = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x);
const filled = (x: unknown): x is string => typeof x === 'string' && !!x.trim();
const equal = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
// Strip presentation labels only. Semantic equivalence still needs a reader.
function resultKey(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
    .replace(/^(?:(?:expected(?: result)?|alternative|result|outcome|stored record|loaded record|visible result)\s*:\s*)+/, '')
    .replace(/[.!]$/, '').trim();
}

export const importCue = /\b(?:imports?|imported|importing|migrations?|migrat(?:e|es|ed|ing)|bulk load)\b/i;
const kinds = ['decision', 'ticket', 'draft', 'guide', 'observation', 'sample'];
const scalar = (x: unknown) => filled(x) || typeof x === 'number' || typeof x === 'boolean';

export function checkCases(input: unknown, add: Issue, trace?: Trace[]) {
  if (!object(input) || !Array.isArray(input.rules) || !input.rules.length)
    throw Error('Expected a nonempty rules array in the case file.');
  const ids = new Set<string>();
  for (const [i, rule] of input.rules.entries()) {
    if (!object(rule) || !filled(rule.id) || !/^[A-Z]+-?\d+$/.test(rule.id))
      throw Error('Invalid rule ID at rules[' + i + ']');
    const id = rule.id;
    const issue = (name: string, message: string) => add('case.' + name, id, message);
    if (ids.has(id)) issue('duplicate', 'Give each rule one case record.');
    ids.add(id);
    const status = rule.status;
    if (status !== 'confirmed' && status !== 'proposed' && status !== 'open')
      issue('status', 'Use confirmed, proposed or open.');
    const match = trace?.find(r => r.id === id);
    if (trace && !match) issue('orphan', 'This case has no matching rule in the draft.');
    if (match && match.status !== status) issue('drift', 'Reconcile the draft status with the case file.');
    const sources = rule.sources;
    if (!Array.isArray(sources) || !sources.length ||
        !sources.every(s => object(s) && filled(s.ref) && filled(s.claim) && filled(s.kind) && kinds.includes(s.kind)))
      issue('evidence', 'Give every source its kind, durable reference and scoped claim.');
    else {
      if (status === 'confirmed' && !sources.some(s => s.kind === 'decision'))
        issue('authority', 'Identify the approval record for the rule. A sample or ticket alone cannot confirm it.');
      if (status === 'confirmed' && sources.some(s => s.kind === 'decision')) {
        const decisions = sources.filter(s => s.kind === 'decision' && filled(s.condition));
        const test = rule.testCondition;
        if (!decisions.length || !filled(test))
          issue('condition', 'Record the governing decision condition and the test condition independently.');
        else if (!decisions.some(s => equal(s.condition, test)))
          issue('scope', 'The test and the cited decision use different conditions. Verify the trigger or split out the unsettled case.');
      }
      if (sources.some(s => s.kind === 'sample' && !filled(s.limits)))
        issue('limits', 'Name the untested inputs, access limits or unknown settings of the sample.');
      if (rule.conflict === true && (new Set(sources.map(s => s.ref.trim())).size < 2 || !filled(rule.resolution)))
        issue('conflict', 'Record both sources and explain which governs or what would resolve the disagreement.');
    }
    if (rule.conflict !== undefined && typeof rule.conflict !== 'boolean')
      issue('conflict', 'Set conflict to true or false.');
    if (status !== 'confirmed' && (!filled(rule.question) || !rule.question.includes('?')))
      issue('question', 'Record the outstanding choice as a question.');
    const importEvidence = Array.isArray(sources) && sources.some(s =>
      object(s) && filled(s.claim) && importCue.test(s.claim));
    if (rule.import !== undefined || rule.importRule === true || match?.importRule ||
        importEvidence || (filled(rule.question) && importCue.test(rule.question))) {
      const m = rule.import;
      if (!object(m) || !filled(m.defaultMode) || !filled(m.selectedMode) || !filled(m.access) ||
          !filled(m.loadedRecord) || !filled(m.visibleResult) || !resultKey(m.loadedRecord) ||
          !resultKey(m.visibleResult) || resultKey(m.loadedRecord) === resultKey(m.visibleResult))
        issue('import', 'Specify default and selected modes, verification access, the loaded record and a separate user result.');
    }
    // Open decisions can stay unresolved without manufacturing an expected result.
    if (status === 'open' && rule.cases === undefined) continue;
    if (!filled(rule.alternative) || !Array.isArray(rule.cases) || rule.cases.length < 2) {
      issue('pair', 'Name a competing implementation and supply a baseline and a changed case.');
      continue;
    }
    const results = new Map<string, [string, string]>();
    let last: Obj | undefined;
    let distinguishable = false;
    for (const [j, c] of rule.cases.entries()) {
      const label = 'Case ' + (j + 1) + '. ';
      if (!object(c) || !object(c.inputs) || !Object.keys(c.inputs).length ||
          !Object.entries(c.inputs).every(([k,v]) => k.trim() && scalar(v)) ||
          !filled(c.expected) || !filled(c.alternative)) {
        issue('shape', label + 'Use named scalar inputs and two observable results.');
        continue;
      }
      const inputs = c.inputs;
      const key = JSON.stringify(Object.keys(inputs).sort().map(k => [k, inputs[k]]));
      const prior = results.get(key);
      if (prior && (!equal(prior[0], c.expected) || !equal(prior[1], c.alternative)))
        issue('inconsistent', label + 'The same inputs predict different results. Record the missing state.');
      results.set(key, [c.expected, c.alternative]);
      if (last) {
        const keys = Object.keys(inputs);
        if (keys.length !== Object.keys(last).length || keys.some(k => !Object.hasOwn(last!, k)))
          issue('fields', label + 'Use the same input fields throughout the sequence.');
        else if (keys.filter(k => inputs[k] !== last![k]).length !== 1)
          issue('change', label + 'Change exactly one input from the preceding case.');
      }
      const expected = resultKey(c.expected), alternative = resultKey(c.alternative);
      if (!expected || !alternative) issue('shape', label + 'Describe both outcomes after the labels.');
      else if (expected !== alternative) distinguishable = true;
      last = inputs;
    }
    if (!distinguishable)
      issue('indistinguishable', 'Both implementations give the same results. Expose a difference before testing exclusions or fallback.');
  }
  for (const item of trace ?? []) {
    if (!ids.has(item.id) && (item.status === 'confirmed' || item.importRule))
      add('case.uncovered', item.id, 'Include this confirmed or import rule in the private case file.');
  }
  return [...ids];
}
