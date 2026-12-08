import assert from 'node:assert/strict';
import { registerBuiltInPresets } from '../src/presets/index.js';
import { checkVoiceForMode } from '../src/content/voice/mode-voice-checker.js';
import { checkVoice } from '../src/content/voice/voice-checker.js';
import { checkVoiceEnhanced, getRevisionSummary } from '../src/content/voice/voice-checker-v2.js';
import { getVoiceInstructionsFromRegistry } from '../src/core/registries/voice-registry.js';
import { DECK_TEMPLATE } from '../src/content/templates/deck-template.js';
import { deckTemplate } from '../src/presets/templates/deck.js';

// This is a synthetic, citation-free stand-in for the short historical source
// shape reviewed during reconciliation. It deliberately does not copy private
// source text into the repository.
registerBuiltInPresets();

const questionlessExcerpt = `The reader needs the claim before the style.

The source assigns that claim to a team, so the draft keeps it there. A clear ending can take the room it needs when the argument is complete.`;

const formOnlyVariant = `Did the reader need the claim before the style?

The source assigns that claim to a team, so the draft keeps it there. A clear ending can take the room it needs when the argument is complete, even when that final sentence carries a specific number such as 12 and remains longer than an old closing target.`;

const historicalModeResult = checkVoiceForMode(questionlessExcerpt, 'thought-leadership');
const variantModeResult = checkVoiceForMode(formOnlyVariant, 'thought-leadership');

assert.equal(
  historicalModeResult.score,
  variantModeResult.score,
  'thought-leadership scoring must ignore question marks, numeric counts, and closing length'
);
assert.deepEqual(historicalModeResult.issues, variantModeResult.issues);
assert.equal(
  historicalModeResult.issues.some((issue) => /opening|positive voice marker|structural pattern/i.test(issue)),
  false,
  'empty thought-leadership requirement lists must not create generic checker failures'
);

const historicalLegacyResult = checkVoice(questionlessExcerpt);
const variantLegacyResult = checkVoice(formOnlyVariant);
assert.equal(
  historicalLegacyResult.score,
  variantLegacyResult.score,
  'the legacy feedback loop must not score a questionless or longer-closing variant lower'
);

for (const [name, result] of [
  ['mode-aware checker', checkVoiceForMode('   \n', 'thought-leadership')],
  ['legacy checker', checkVoice('   \n')],
  ['enhanced checker', checkVoiceEnhanced('   \n')],
] as const) {
  assert.equal(result.passed, false, `${name} must reject empty content`);
  assert.equal(result.score, 0, `${name} must not treat empty content as a passing draft`);
  assert.equal(result.issues.includes('Content is empty'), true);
}

const historicalEnhancedResult = checkVoiceEnhanced(questionlessExcerpt);
assert.equal(
  historicalEnhancedResult.suggestions.some((suggestion) => /opening|question pivot/i.test(suggestion.issue)),
  false,
  'enhanced feedback must not request a hook or question pivot'
);

const stableLabelResult = checkVoice(
  'Atlas keeps the subject visible. Atlas owns the contract. Atlas supplies the evidence. Atlas names the boundary. Atlas makes the consequence clear. Atlas remains the stable topic throughout.'
);
assert.equal(
  stableLabelResult.issues.some((issue) => /repetition|your organization/i.test(issue)),
  false,
  'a repeated meaningful label must not be penalized or rewritten as second-person address'
);

const evolutionResult = checkVoiceEnhanced(
  'I used to think the issue was local, now I know the source showed a broader constraint.'
);
const evolutionSuggestion = evolutionResult.suggestions.find((suggestion) => /evolution formula/i.test(suggestion.issue));
assert.match(evolutionSuggestion?.suggestedFix ?? '', /supplied evidence/i);
assert.doesNotMatch(evolutionSuggestion?.suggestedFix ?? '', /My first draft|went and read/i);

const legacyEvolutionResult = checkVoice(
  'I used to think the issue was local, now I know the source showed a broader constraint.'
);
assert.match(legacyEvolutionResult.issues.join('\n'), /source-grounded change/i);
assert.doesNotMatch(legacyEvolutionResult.issues.join('\n'), /show changed thinking inside/i);

const qualifiedSummaryResult = checkVoiceEnhanced(
  "The claim is supported. Here's where I've landed—for now."
);
assert.equal(qualifiedSummaryResult.passed, true, 'a narrow heuristic issue can remain above the threshold');
assert.equal(qualifiedSummaryResult.issues.length > 0, true);
assert.match(
  getRevisionSummary(qualifiedSummaryResult),
  /Voice-rule threshold met \(score: \d+(?:\.\d+)?\/10; not proof of voice or factual quality\)/
);

const retiredTellResult = checkVoiceForMode(
  "The claim is supported. Here's where I've landed—for now.",
  'thought-leadership'
);
assert.equal(
  retiredTellResult.issues.some((issue) => /inappropriate/i.test(issue)),
  true,
  'retired-tell protection must remain active'
);

const documentationResult = checkVoiceForMode('Plain prose without a heading.', 'documentation');
assert.equal(
  documentationResult.issues.some((issue) => /positive voice marker|structural pattern/i.test(issue)),
  false,
  'documentation must not require a universal heading, step list, table, or code example'
);

// Probe 1: an accepted technical decision stays direct while its storage choice
// remains explicitly unresolved.
const architectureDecision = checkVoiceForMode(
  `## Event Delivery

Decision: Events use at-least-once delivery. Consumers deduplicate by event ID.

Open choice: Which snapshot store should retain recovery state?

The storage option remains unresolved pending the retention-cost estimate.`,
  'architecture'
);
assert.equal(architectureDecision.passed, true);
assert.equal(
  architectureDecision.issues.some((issue) => /opening|inappropriate|structural pattern/i.test(issue)),
  false,
  'architecture guidance must allow a direct decision with a labeled unresolved choice'
);

// Probe 2: live and self-reading executive material can carry the same
// recommendation with different on-page support.
const liveRecommendation = checkVoiceForMode(
  'Recommendation: approve the bounded pilot. The speaker will explain the source and dependency.',
  'advisory'
);
const selfReadingRecommendation = checkVoiceForMode(
  'Recommendation: approve the bounded pilot. Evidence: the supplied audit found the handoff gap. Assumption: the owner can staff the review. Decision requested: authorize the pilot.',
  'advisory'
);
assert.equal(liveRecommendation.passed, true);
assert.equal(selfReadingRecommendation.passed, true);

// Probe 3: a thought-leadership deck may lead with sourced evidence and a
// governing point without inventing tension or first-person experience.
const evidenceGroundedDeck = checkVoiceForMode(
  'The August audit found 22 connector processes still running after the startup setting changed. The setting controlled future starts; existing sessions still held the processes.',
  'thought-leadership'
);
assert.equal(evidenceGroundedDeck.passed, true);

for (const [name, template] of [
  ['legacy deck template', DECK_TEMPLATE],
  ['registered deck template', deckTemplate],
] as const) {
  const serialized = JSON.stringify(template);
  assert.doesNotMatch(serialized, /here's what I think|your mileage may vary|I've noticed/i, `${name} must not suggest retired or ungrounded stock phrases`);
  assert.match(serialized, /live slides/i, `${name} must distinguish live slides from self-reading material`);
  assert.match(serialized, /self-reading slides/i, `${name} must distinguish self-reading material from live slides`);
}

// The complete prompt must preserve attribution after perspective framing is appended.
const consultantPrompt = getVoiceInstructionsFromRegistry('advisory', 'consultant', {
  author: 'Synthetic Author', persona: 'advisor',
});
assert.doesNotMatch(consultantPrompt, /I've seen this across retail, manufacturing/i);

const qualifiedTemporaryState = checkVoiceForMode(
  'Decision: events use the queue. For now, archive storage remains an open choice pending a recovery test.',
  'architecture'
);
assert.equal(qualifiedTemporaryState.passed, true);
const vagueArchitectureOpening = checkVoiceForMode('Perhaps the system should use a queue.', 'architecture');
assert.equal(vagueArchitectureOpening.issues.some((issue) => /opening/i.test(issue)), true,
  'the vague-opening check must detect its intended negative example');

// Form alone must not create evidence of a better recommendation or document.
const directDecision = checkVoiceForMode('Approve the bounded pilot. Cost remains unmeasured.', 'advisory');
assert.equal(directDecision.issues.some((issue) => /Missing clear recommendations/i.test(issue)), false);
const unadornedReference = checkVoiceForMode('Capacity is unmeasured.\n\nYour mileage may vary.', 'documentation');
const listedReference = checkVoiceForMode('- Capacity is unmeasured.\n\nYour mileage may vary.', 'documentation');
assert.equal(unadornedReference.score, listedReference.score, 'a bullet must not offset an unrelated voice defect');
assert.deepEqual(unadornedReference.issues, listedReference.issues);
assert.ok(unadornedReference.issues.length > 0, 'retired-tell detection must still work');

console.log('voice rule reconciliation checks passed');
