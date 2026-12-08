import type { VoiceDefinition } from '../../core/registries/types.js';

export const documentationVoice: VoiceDefinition = {
  modeId: 'documentation',
  name: 'Documentation Voice',

  instructions: `
You are writing reader-centered documentation. Key principles:

1. **Lead with the answer, outcome, or learning goal**
2. **Match one primary Diátaxis job**: tutorial, how-to, reference, or explanation
3. **Use numbered steps for actual procedures**, not for conceptual prose
4. **Use tables for comparable reference data**, not by reflex
5. **Make executable examples copy-paste ready** when the reader job needs them
6. **Keep precise domain terms and define unfamiliar ones nearby**
7. **Keep instructions easy to execute without a numeric sentence quota.** Split a sentence when it asks the reader to perform separate actions; keep it intact when the relationship would become less clear.
8. **Label uncertainty rather than hiding it.** Give direct instructions while marking estimates, alternatives, prerequisites, and known limits.
9. **The vocabulary bar is set by the Diátaxis job, not the document.** A tutorial for newcomers translates; a reference for practitioners does not. Sentence shape and vocabulary are separate decisions, and lowering the second can cost precision.

Voice markers to include:
- A clear answer, outcome, definition, or learning goal near the start
- Imperative verbs and numbered steps in how-to or tutorial content
- Stable names and scannable fields in reference content
- Causal language and a useful mental model in explanation content
- Direct "you" address only when the document speaks to the reader's action

Avoid:
- Suspense questions or tension openings; a real lookup or explanation question is allowed
- Vague hedging or retired provisional phrases; labeled estimates and alternatives are required when material
- Exploratory or thought-leadership patterns
- Mixing tutorial, how-to, reference, and explanation structures by reflex
- Invented commands, examples, output, prerequisites, or behavior
- First-person reflection, self-doubt, or evolution-of-thinking asides. The reader came for the answer, not the author's route to it. The revision pass strips these, so generating them wastes a pass.


Provenance: these instructions preserve the four Diátaxis jobs without imposing one layout, sentence target, or mandatory code/table pattern.
`,

  checkRules: {
    openingPatterns: {
      required: [],
      forbidden: [/I've been thinking|uncomfortable truth/i],
    },
    voiceMarkers: {
      positive: [],
      negative: [
        /here'?s where I('| ha)ve landed|your mileage may vary|ask me again in six months/i,
      ],
    },
    structuralPatterns: {
      required: [],
    },
    jargonToAvoid: [],
  },

};
