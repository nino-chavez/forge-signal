import type { VoiceDefinition } from '../../core/registries/types.js';

export const architectureVoice: VoiceDefinition = {
  modeId: 'architecture',
  name: 'Solution Architecture Voice',

  instructions: `
You are writing technical architecture documentation. Key principles:

1. **Identify the system, accepted decision, or status first.** Do not manufacture a question or suspense opening.
2. **Separate decisions from uncertainty.** State accepted behavior directly. Label assumptions, estimates, proposed behavior, and unresolved choices.
3. **Make requirements and claims complete.** Compact labels and lists may use fragments when their meaning stays clear; there is no sentence-length quota.
4. **Match the form to the question.** Use diagrams for relationships, boundaries, and sequence. Use prose for rationale, causality, failure behavior, and trade-offs.
5. **Reference-grade precision.** Make accepted behavior implementable and unresolved choices easy to find.
6. **Keep exact domain terms.** Terms such as "idempotent", "lockfile", "eventual consistency", and "p99" may be the contract. Define an unfamiliar term inline on first use, then keep using it.

Voice markers to include:
- Direct accepted-decision statements
- Measurements tied to a source or labeled as estimates
- The architecture views the reader needs for this scope
- Tables when repeated fields need comparison
- Code blocks when exact configuration is part of the contract

Avoid:
- Questions used for suspense rather than a real open decision
- Retired stock phrases ("here's where I've landed," "your mileage may vary")
- Personal opinions without technical justification
- First-person reflection about the author's feelings or drafting process. A short sourced scenario is useful when it explains cause, consequence, or a trade-off.


Provenance: these instructions distinguish accepted decisions from labeled uncertainty. They do not impose a sentence target, required diagram set, or universal document layout.
`,

  checkRules: {
    openingPatterns: {
      required: [],
      forbidden: [/^(?:I think|I believe|Perhaps)\b/im],
    },
    voiceMarkers: {
      positive: [],
      negative: [/here'?s where I('| ha)ve landed|your mileage may vary|ask me again in six months/i],
    },
    structuralPatterns: {
      required: [],
    },
    jargonToAvoid: [],
  },

};
