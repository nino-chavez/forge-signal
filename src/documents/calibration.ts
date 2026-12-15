// Planning defaults and review prompts, never a substitute for checking the page.
export const firstRead = {
  depth: 'initial assessment',
  approach: 'Solutions advisory',
  questions: [
    'What can the requester confidently relay, including any relevant relationship?',
    'Which documented difference changes what the end reader should do first?',
    'What alternative goal or new evidence would change that advice?',
    'What small check would distinguish the options, and how would each result affect the advice?',
  ],
  bodyPages: 2,
  maxWords: 700,
  maxTables: 1,
  maxCriteria: 4,
  maxCellWords: 45,
  guidance: 'Aim for one or two body pages, excluding a required cover. Explain the question and conclusion, compare the few differences that could change the answer, then give a practical example or next question. Assume professional competence. Connect a documented difference to its practical consequence for this reader and say what would change that view. If evidence cannot distinguish the options, explain why. Cut generic category lessons. For a request for judgment, use a Solutions advisory. Distinguish what to evaluate first from a purchase choice. Give the requester a usable answer and the end reader a concrete check. Test a plausible alternative goal. Keep extra research in working notes. Preserve material caveats and explain exceptions in the review record.',
};

export function depthPlan(profile?: string) {
  if (profile === 'functional-specification') return { depth: 'requirements', guidance: 'Connect each actor and rule to evidence, status, observable tests, exceptions and unresolved decisions.' };
  if (profile === 'vendor-comparison') return firstRead;
  return profile
    ? { depth: 'decision', guidance: 'Retain the evidence, trade-offs, risks and authority needed to decide. Move implementation detail to supporting material unless requested.' }
    : { depth: 'audience task', guidance: 'Include the context and example the audience needs to act. Give each section one job and cut repeated points.' };
}

export const calibration = [
  'Score each version independently before comparing. Apply the same standard to every draft. Reward the answer and evidence, not length, terse prose, visual polish or a preferred template.',
  'When judgment is requested, quote the link between evidence and a case-specific consequence. If the advice survives swapping in unrelated options, explain what the reader still cannot decide and score missing reasoning at most 3. A justified tie with a discriminating question can be sufficient.',
  'For advisory work, use synthesis to state what the requester can relay and what the end reader can do differently. Challenge the advice with a plausible alternative goal or new evidence. Explain where the proposed check discriminates between options. Separate evaluation order from purchase authority. Do not penalize a factual lookup for omitting advice.',
  'Anchor scores to reader impact. 5 usable now. 4 optional polish. 3 a specific misunderstanding or missing step requires revision. 2 major reconstruction. 1 unusable. Release only if every score is at least 4 and no blocker remains.',
  'For scores below 4 and blockers, cite the page or item, exact words or visual defect, conflicting evidence or missing context, reader consequence and smallest repair. Separate optional preferences from errors.',
  'A clearly suggested lead is not an assigned owner. A conditional checkpoint is not a deadline. Judge their relevance separately. Missing results do not show no test occurred. Evidence about one component cannot prove a product-wide claim.',
  'Check the task each page serves. Flag dense cells, unexplained terms, repeated evidence, stranded rows and empty continuations only with concrete reader impact. Never require padding or shrink type to hit a target.',
].join(' ');

export function disagreements(a: Record<string, number>, b: Record<string, number>) {
  return Object.keys(a).filter(k => Math.abs(a[k] - b[k]) >= 2 || (a[k] < 4) !== (b[k] < 4));
}
