// Triage signals for a human evidence review, never proof of a supplier's capabilities.
export type Passage = { kind: string; prose: string };
type Flag = (rule: string, location: string, message: string, severity: 'review') => void;

const branches = [
  [
    'one',
    /\b(?:only one|one alone|sole|single qualifying|only (?:qualifying|eligible|vendor|supplier|offer|bid|option)|exactly one)\b/i,
    /\b(?:choose|select|proceed|recommend|confirm|approve|award|use|advance|take|accept|buy|pick|check)\b/i,
  ],
  [
    'both',
    /\b(?:both|multiple|two or more|several|more than one)\b/i,
    /\b(?:lower|lowest|prefer|choose|rank|compare|select|best|score|favor|cheaper|recommend|value)\b/i,
  ],
  [
    'neither',
    /\b(?:neither|none|no (?:offer|supplier|vendor|plan|bid|option|proposal|candidate)s?)\b/i,
    /\b(?:defer|pause|wait|reopen|decline|reject|retest|stop|revisit|postpone|do not (?:buy|recommend|select|purchase|award)|hold)\b/i,
  ],
  [
    'open',
    /\b(?:open|pending|unknown|missing|untested|incomplete|unresolved|unverified|outstanding|inconclusive)\b/i,
    /\b(?:obtain|request|ask|verify|keep|remain|leave|resolve|collect|retest|confirm|seek|defer|wait|hold|pause|need|gather|check|until)\b/i,
  ],
] as const;
const qualifies =
  /\b(?:qualif\w*|pass\w*|meets?|eligible|clear\w*|satisf\w*|fits?|viable|acceptable|compliant)\b/i;

export function reviewDecision(blocks: Passage[], flag: Flag, selection = true) {
  const seen = new Map<string, number>();
  const paths = new Set<string>();
  for (const [i, { kind, prose }] of blocks.entries()) {
    const s = prose.replace(/[’‘]/g, "'").trim();
    if (!s) continue;
    const where = 'Block ' + (i + 1) + ' · ' + s.slice(0, 65);
    if (
      /\b(?:(?:nobody|no one) (?:on|in) (?:our|the) [^.]{0,50}team|(?:we|our team) (?:have|has) (?:no relationship|never used|no experience)|client's stated (?:lean|preference)|both (?:products|tools|vendors) (?:document what .* needs|meet (?:the|their|our) needs))\b/i.test(
        s,
      )
    )
      flag(
        'evidence.attribution',
        where,
        'Verify the speaker, scope and date. Attribute the specific evidence or leave the broader claim open.',
        'review',
      );
    for (const sentence of s.split(/(?<=[.!?])\s+/)) {
      if (
        /\b(?:partner(?:ship| status| relationship)?|affiliation|reseller)\b/i.test(sentence) &&
        /\b(?:tie[ -]?break\w*|break(?:s|ing)? (?:a |the )?tie|give\w* (?:the )?edge|prefer\w*|favor\w*|extra points)\b/i.test(
          sentence,
        ) &&
        !/\b(?:never|cannot|must not|do not|does not|is not|no credit|can't|won't|isn't)\b/i.test(sentence)
      )
        flag(
          'decision.conflict',
          where,
          'Remove preference based on partner status. Compare a verified buyer benefit under the same rule for all suppliers.',
          'review',
        );
    }
    if (kind === 'p' && s.split(/\s+/).length >= 18) {
      const key = s.toLowerCase();
      if (seen.has(key))
        flag(
          'economy.repeat',
          where,
          'Merge this repeated paragraph with block ' + seen.get(key) + '.',
          'review',
        );
      else seen.set(key, i + 1);
    }
  }
  // Preserve a table row or list item as a unit. Never count a list of labels alone.
  for (const { prose } of blocks) {
    for (const sentence of prose.split(/(?<=[.!?])\s+/)) {
      for (const [id, condition, action] of branches)
        if (
          condition.test(sentence) &&
          action.test(sentence) &&
          (id === 'open'
            ? /\b(?:evidence|proof|results?|tests?|checks?|verification|quotes?|data|requirements?|decision|purchase)\b/i.test(
                sentence,
              )
            : qualifies.test(sentence))
        )
          paths.add(id);
    }
  }
  for (const [id] of selection ? branches : [])
    if (!paths.has(id))
      flag(
        'decision.' + id,
        'Decision rule',
        'State the action when ' +
          {
            one: 'only one supplier meets the agreed criteria',
            both: 'both qualify',
            neither: 'neither qualifies',
            open: 'required evidence remains open',
          }[id] +
          '.',
        'review',
      );
  const sections = blocks.filter((b) => b.kind === 'h1').length;
  const words = blocks
    .map((b) => b.prose)
    .join(' ')
    .trim()
    .split(/\s+/).length;
  if (sections > 6 || words > 1800)
    flag(
      'economy.length',
      'Document',
      'Check the need for each section. Combine related tasks and inspect the actual print breaks. Document any justified exception during review.',
      'review',
    );
}
