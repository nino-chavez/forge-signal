import { importCue } from './spec-cases.js';
// Visible authoring contract. Never infer approval or test results from prose.
export const functional = 'functional-specification';
export const starter = {
  rule: 'FR-1 · Confirmed. [Actor, condition and observable result.] [Decision name](https://example.org/decision)',
  test: 'Test FR-1. Given [initial state], when [action], then [observable result].',
  exception: 'Exception FR-1. Given [changed condition], when [action], then [different observable result].',
};
export const guidance = [
  'Before drafting, use document preflight --template. For each disputed or high-impact rule, compare two implementations and vary one input. Run preflight on the private case file and reuse it with --cases during audit and check.',
  'For confirmed rules extract condition on the governing decision source and testCondition on the rule independently. Compare the trigger and the facts in each scenario. Mark imports with importRule true and include import details.',
  'For isolation tests change a record exclusive to the target. For duplicate tests verify both active inputs reach the same user before blocking the item. Verify owners and deadlines separately.',
  'Open with who will adapt or approve this work. Define status terms, systems, roles and sample data before using them. Keep IDs stable across edits.',
  'Read the current decision, ticket criteria, guide, earlier draft and reported results separately. State the exact conflict and which outcome changes. A backlog item specifies intent. It cannot prove deployment.',
  'Separate write confirmation from user-visible results. Distinguish request identifiers from storage keys. Test normal, delegated and directly signed-in users separately at the same account.',
  'Test the eligible case before exclusion. Separate omission, explicit denial, empty results, absent configuration and service failure. Vary scope and specificity separately. Check ties and fallback.',
  'For imports record the default, selected mode, access prerequisites, source sample, loaded record, user outcome and untested paths. Distinguish a rehearsal request from an approved cutoff.',
  'Introduce the actor, goal, trigger, scope and system boundary. Distinguish observed behavior from proposed changes.',
  'Give each rule a stable ID, status and observable behavior. Link the governing source beside a confirmed rule. Verify its scope and currency manually.',
  'Use one paragraph per record. Replace bracketed fields. Repeat records as needed.',
  ...Object.values(starter),
  'For Proposed rules label tests and exceptions conditional. For Open rules state the question. For both add Decision FR-1. [Question? Effect on test and how to resolve it.]',
  'Walk one realistic case through the rules. Change one fact and explain what changes. Check permissions, failures and data transitions where relevant.',
  'Review the complete render against the original ask and evidence. Confirm every expected outcome independently. Keep open decisions out of sign-off.',
];
export type Passage = { kind: string; prose: string; links: string[] };
type Issue = (rule: string, location: string, message: string, severity?: 'error' | 'review') => void;
type Rule = { importRule?: boolean; id: string; status: string; links: string[]; tests: number; exceptions: number; decisions: number; references: string[] };

export function auditSpecification(blocks: Passage[], add: Issue) {
  const rules = new Map<string, Rule>();
  const scenarios = new Map<string, Map<string, string>>();
  for (const { prose } of blocks) {
    const at = prose.slice(0, 85);
    if (/\b(?:backlog (?:story|ticket)|ticket|[A-Z]{2,}-\d+)\s+(?:[A-Z]+-\d+\s+)?(?:returns|enforces|prevents|blocks|implements|delivers|stores)\b/i.test(prose))
      add('spec.implementation', at, 'Does this describe a ticket or observed behavior? Name the build evidence or attribute the requirement to the ticket.', 'review');
    const overclaim = prose.split(/(?<=[.!?])\s+/).some(sentence => {
      if (!/\b(?:dry[ -]run|sample (?:run|import|data))\b/i.test(sentence)) return false;
      const unclearMode = /\bdefault\b/i.test(sentence) &&
        !/\b(?:selected|used|ran in|unknown|unreported|unspecified|not recorded|does not (?:say|identify))\b/i.test(sentence);
      const claim = /(?<!not )\b(?:proves?|guarantees?|confirms?|validates?)\b(?!\s+(?:whether|if)\b)/i;
      return unclearMode || claim.test(sentence.replace(/^(?:please )?(?:confirm|validate|verify)\b/i, ''));
    });
    if (overclaim)
      add('spec.sample', at, 'Limit the claim to the recorded inputs and mode. Identify untested dependencies and verification access.', 'review');
    if (/\b(?:yes|no)\s*,\s*(?:yes|no)\s*,\s*(?:yes|no)\b/i.test(prose))
      add('spec.actors', at, 'Pair each expected result with its actor, session and scope.', 'review');
  }
  const records: { type: string; id: string; body: string }[] = [];
  let current: Rule | undefined;
  let intro = false;
  let afterHeading = false;
  const statusLabel = /^(Confirmed|Proposed|Open)(?=[.:]|$)[.: ]*/i;
  for (const { kind, prose, links } of blocks) {
    const entry = /^(Test|Exception|Decision)\s+([A-Z]+-?\d+)\b[. :·–—-]*([\s\S]*)$/i.exec(prose);
    if (entry) {
      records.push({ type: entry[1].toLowerCase(), id: entry[2].toUpperCase(), body: entry[3] });
      current = undefined;
      continue;
    }
    const match = /^([A-Z]+-?\d+)\s*[·:–—-]\s*(.*)$/.exec(prose);
    if (match) {
      const [, id, rest] = match;
      if (rules.has(id)) add('spec.duplicate', id, 'Give each rule one unique ID.');
      const status = statusLabel.exec(rest);
      afterHeading = kind.startsWith('h');
      current = { id, status: status?.[1].toLowerCase() ?? 'unmarked', links: [], tests: 0, exceptions: 0, decisions: 0, references: [] };
      rules.set(id, current);
      if (status && !rest.slice(status[0].length).trim() && !afterHeading)
        add('spec.behavior', id, 'State the behavior or the unresolved question.');
    } else if (kind.startsWith('h')) current = undefined;
    else if (current && afterHeading) {
      const label = statusLabel.exec(prose);
      if (label && current.status === 'unmarked') current.status = label[1].toLowerCase();
      afterHeading = false;
    }
    else if (!rules.size && kind === 'p' && prose.split(/\s+/).length >= 6) intro = true;
    if (current) {
      if (importCue.test(prose)) current.importRule = true;
      current.links.push(...links);
      if (!kind.startsWith('h') && current.status !== 'unmarked') current = undefined;
    }
  }
  if (!intro) add('spec.scope', 'Opening', 'Introduce the actor, goal and scope before the rules.', 'review');
  if (!rules.size) add('spec.rules', 'Document', 'Identify each functional rule, for example FR-1 · Confirmed. …');
  for (const { id, type, body } of records) {
    const rule = rules.get(id);
    if (!rule) { add('spec.orphan', id, 'No rule matches this ' + type + '.'); continue; }
    if (importCue.test(body)) rule.importRule = true;
    if (type === 'decision') {
      rule.decisions++;
      if (!body.includes('?')) add('spec.question', id, 'State the question and how the answer changes the test.', 'review');
      continue;
    }
    if (type === 'exception' && /^not applicable because .+/i.test(body)) {
      add('spec.exceptionReason', id, 'Verify the reason for omitting a boundary case.', 'review');
      rule.exceptions++;
      continue;
    }
    const parts = /\bgiven\s+(.+?)\bwhen\s+(.+?)\bthen\s+(.+)/i.exec(body);
    if (parts) {
      const normal = (s: string) => s.toLowerCase().trim().replace(/[.,]+$/, '');
      const setup = JSON.stringify([normal(parts[1]), normal(parts[2])]);
      const bySetup = scenarios.get(id) ?? new Map<string, string>();
      const result = normal(parts[3]);
      if (bySetup.has(setup)) {
        const same = bySetup.get(setup) === result;
        add(same ? 'spec.repeatedCase' : 'spec.conflictingCase', id, same ?
          'The same setup and result repeat. Change one input to exercise the exception.' :
          'The same setup predicts different results. State the condition or decision that separates them.', 'review');
      }
      bySetup.set(setup, result);
      scenarios.set(id, bySetup);
    }
    if (type === 'test') rule.tests++;
    else rule.exceptions++;
    if (!/\bgiven\s+.+?\bwhen\s+.+?\bthen\s+\w/i.test(body))
      add('spec.scenario', id, 'Give the ' + type + ' an initial state, action and observable result using Given, When, Then.', 'review');
    if (/\bthen\s+(?:it works|works|success|as expected|the system works)\b/i.test(body))
      add('spec.outcome', id, 'Replace the generic result with a visible state or exact change.');
    if (['open','proposed'].includes(rule.status) && !/\b(?:conditional|if approved|if agreed|if adopted)\b/i.test(body))
      add('spec.conditional', id, 'Mark this ' + type + ' conditional until the decision is recorded.');
  }
  // Retain narrative references for the reviewer. A mention cannot prove coverage.
  for (const { prose } of blocks) {
    if (/^(Test|Exception|Decision)\s+[A-Z]+-?\d+\b/i.test(prose)) continue;
    for (const id of new Set(prose.match(/\b[A-Z]+-?\d+\b/g))) {
      const rule = rules.get(id);
      if (rule && !new RegExp('^' + id + '\\s*[·:–—-]').test(prose)) {
        const sentences = prose.split(/(?<=[.!?])\s+/);
        const at = sentences.findIndex(t => new RegExp('\\b' + id + '\\b').test(t));
        const excerpt = sentences.slice(at, at + (sentences[at].length < 32 ? 2 : 1)).join(' ');
        rule.references.push(excerpt);
      }
    }
  }
  for (const r of rules.values()) {
    const decisionCue = r.references.find(t =>
      /^(?:[A-Z]+-?\d+[, ]+(?:and )?)*[A-Z]+-?\d+\.\s+(?:ask|decide|confirm|resolve)\b/i.test(t));
    const testCue = r.references.find(t => /^expected\b/i.test(t)) ?? r.references.find(t => /\b(tests?|expected|example|verify)\b/i.test(t));
    r.links = [...new Set(r.links)];
    if (r.status === 'unmarked') {
      const missing = [!r.tests && 'acceptance test', !r.exceptions && 'boundary case'].filter(Boolean);
      const prompt = missing.length ? ' Check existing examples for the ' + missing.join(' and ') + ' before adding text.' : '';
      add('spec.status', r.id, 'Mark Confirmed, Proposed or Open beside the ID.' + prompt, 'review');
      continue;
    }
    if (r.status === 'confirmed' && !r.links.length)
      add('spec.source', r.id, 'Link the named governing source alongside the confirmed rule.');
    if (['open','proposed'].includes(r.status) && !r.decisions)
      add('spec.decision', r.id, decisionCue ? 'Verify the decision mapping in “' + decisionCue + '”' :
        'Record the decision question and which expected result depends on it.', decisionCue ? 'review' : 'error');
    if (r.status !== 'open' && !r.tests)
      add('spec.test', r.id, testCue ? 'Verify the acceptance mapping in “' + testCue + '”' :
        'Map an acceptance test to this ID. Check existing examples before adding copy.', testCue ? 'review' : 'error');
    if (r.status !== 'open' && !r.exceptions)
      add('spec.exception', r.id, 'Trace a boundary case to this rule or explain why none applies.', 'review');
  }
  return [...rules.values()];
}
