import { depthPlan } from './calibration.js';
import { readFileSync } from 'node:fs';
import type { profiles } from './profiles.js';

// Choose the communication format before the generator, file extension or issuer template.
const intents = ['answer', 'update', 'explain', 'demonstrate', 'discuss', 'teach',
  'execute', 'lookup', 'decide', 'compare-vendors', 'select-vendor', 'record-architecture', 'specify'] as const;
const deliveries = ['live', 'async', 'both'] as const;
const familiarity = ['new', 'mixed', 'familiar'] as const;
const roles = ['team', 'sponsor', 'implementer', 'general'] as const;
const visuals = ['none', 'project', 'live-demo'] as const;
const media = ['spoken', 'written', 'projected', 'interactive', 'recorded'] as const;
const narratives = {
  comparison: 'Introduce the request, explain the relevant differences and distinguish facts from suggestions.',
  answer: 'Give the answer, evidence and limits.',
  update: 'Connect the change to its impact and next action.',
  walkthrough: 'Set the scene. Connect the problem, worked example, evidence, change and practical takeaway.',
  demonstration: 'Show the starting state, action and observable result.',
  discussion: 'Frame the question, alternatives and next commitment.',
  practice: 'Model a task, invite an attempt and check the result.',
  procedure: 'Explain prerequisites, steps and verification.',
  lookup: 'Organize facts by the questions readers bring.',
  requirements: 'Link each need to its constraints and acceptance criteria.',
  decision: 'Introduce the situation and decision, weigh options and evidence, then give the recommendation and risks.',
} as const;
const formats = {
  comparison: 'Answer the original question with comparable evidence and a useful next question.',
  reply: 'Answer the question directly. Include the supporting fact and any uncertainty.',
  update: 'Lead with what changed, why it matters and what the recipient needs to do.',
  brief: 'Write a self-contained account with enough evidence to follow the reasoning independently.',
  script: 'Write narration and mark pauses and visual cues. Check the playback and transcript.',
  'speaker-notes': 'Write a short spoken opening, timed cues, a concrete example and a closing question.',
  demo: 'Prepare a run of show with a starting state, actions, observable result and fallback if the demo fails.',
  discussion: 'Frame the open question, provide context and capture who will follow up.',
  workshop: 'Give participants a task, worked example, practice time and a way to check the result.',
  guide: 'State prerequisites, ordered steps, expected results and what to do when a step fails.',
  reference: 'Organize by lookup question. Define terms and show source, owner and currency.',
  specification: 'Connect requirements to source decisions, acceptance criteria, exceptions and open issues.',
  decision: 'Name the decision and authority. Compare options against evidence, trade-offs and open risks.',
  deck: 'Plan the point and exact copy of each slide. Run cold and editorial reads before design and review every rendered page.',
} as const;

type Format = keyof typeof formats;
type Profile = keyof typeof profiles;
type Brief = {
  intent: typeof intents[number];
  originalAsk?: string;
  outcome: string;
  audience: string;
  familiarity: typeof familiarity[number];
  role: typeof roles[number];
  delivery: typeof deliveries[number];
  visuals: typeof visuals[number];
  detail: 'brief' | 'context';
  minutes?: number;
  practice?: boolean;
  noSlides?: boolean;
  requested?: Format | 'walkthrough';
  narrative?: keyof typeof narratives;
  medium?: typeof media[number];
  assumptions?: string;
};

export const choices = {
  intent: intents, familiarity, role: roles, delivery: deliveries, visuals,
  detail: ['brief', 'context'], narrative: Object.keys(narratives), medium: media, requested: [...Object.keys(formats), 'walkthrough'],
};

export function readBrief(file: string): Brief {
  return validateBrief(JSON.parse(readFileSync(file === '-' ? 0 : file, 'utf8')));
}

function validateBrief(input: unknown): Brief {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Supply a format brief object');
  const b = input as Record<string, unknown>;
  const allowed = [...Object.keys(choices), 'originalAsk', 'outcome', 'audience', 'minutes', 'practice', 'noSlides', 'assumptions'];
  for (const k of Object.keys(b)) if (!allowed.includes(k)) throw Error('Unknown format field: ' + k);
  for (const [k, values] of Object.entries(choices)) {
    if (['requested', 'medium', 'narrative'].includes(k) && b[k] === undefined) continue;
    if (!(values as readonly unknown[]).includes(b[k])) throw Error(k + ' must be one of ' + values.join(', '));
  }
  for (const k of ['outcome', 'audience']) {
    if (typeof b[k] !== 'string' || !b[k].trim()) throw Error('Describe the ' + k);
  }
  if (b.originalAsk !== undefined && (typeof b.originalAsk !== 'string' || !b.originalAsk.trim()))
    throw Error('Describe the original request in plain language');
  if (b.minutes !== undefined && (typeof b.minutes !== 'number' || !Number.isFinite(b.minutes) || b.minutes <= 0))
    throw Error('minutes must be positive');
  for (const k of ['noSlides', 'practice']) {
    if (b[k] !== undefined && typeof b[k] !== 'boolean') throw Error(k + ' must be a boolean');
  }
  if (b.assumptions !== undefined && typeof b.assumptions !== 'string') throw Error('Describe assumptions in text');
  if (b.noSlides && b.requested === 'deck') throw Error('Resolve the conflicting deck request and noSlides instruction');
  if (b.requested === 'walkthrough' && b.narrative && b.narrative !== 'walkthrough')
    throw Error('Resolve the conflicting walkthrough and narrative instructions');
  if (b.medium === 'projected' && b.delivery === 'async') throw Error('Projection needs a live audience');
  return input as Brief;
}

function decisionProfile(b: Brief): Profile | undefined {
  if (b.intent === 'record-architecture') return 'adr';
  if (b.intent === 'compare-vendors' || b.requested === 'comparison') return 'vendor-comparison';
  if (b.intent !== 'select-vendor' && b.intent !== 'decide' && b.requested !== 'decision') return;
  if (b.role === 'sponsor') return 'client-recommendation';
  return b.intent === 'select-vendor' ? 'vendor-selection' : 'solution-plan';
}

const byIntent = {
  answer: 'answer', update: 'update', explain: 'walkthrough', demonstrate: 'demonstration',
  discuss: 'discussion', teach: 'practice', execute: 'procedure', lookup: 'lookup',
  decide: 'decision', 'compare-vendors': 'comparison', 'select-vendor': 'decision', 'record-architecture': 'decision', specify: 'requirements',
} as const;

function fit(b: Brief): [Format, string] {
  const live = b.delivery === 'live';
  const project = b.medium === 'projected' || (!b.medium && b.visuals === 'project');
  switch (b.intent) {
    case 'decide':
    case 'select-vendor':
    case 'record-architecture':
      return ['decision', 'The reader needs a durable record of the choice, evidence and authority.'];
    case 'compare-vendors':
      return ['comparison', 'The reader wants an assessment of differences. No purchase decision is implied.'];
    case 'specify': return ['specification', 'Implementers need requirements they can trace and test.'];
    case 'execute': return ['guide', 'The reader needs to perform and verify the work.'];
    case 'lookup': return ['reference', 'People need to find individual facts again.'];
    case 'answer': return ['reply', 'The question can be answered in the current channel.'];
    case 'discuss': return ['discussion', 'The group needs to contribute and resolve open questions.'];
    case 'teach':
      if (live && b.practice)
        return ['workshop', 'Participants have a live opportunity to practice and get feedback.'];
      return ['guide', 'Leave steps and a practice check the learner can repeat independently.'];
    case 'update':
      if (!live || !project || b.noSlides || b.detail === 'brief')
        return ['update', 'Readers need the change and its implications quickly.'];
      break;
    case 'demonstrate':
      if (!live && b.medium !== 'recorded') return ['brief', 'Readers must be able to follow the demonstration without a presenter.'];
      break;
  }
  if (b.medium === 'recorded') return ['script', 'A recording needs narration and cues that work on replay.'];
  if (live && (b.medium === 'interactive' || (!b.medium && b.visuals === 'live-demo')))
    return ['demo', 'The audience can watch the behavior directly.'];
  if (live && project && !b.noSlides && (b.medium === 'projected' || b.detail !== 'context'))
    return ['deck', 'The audience needs to inspect visuals together while the speaker explains them.'];
  if (live && (b.medium === 'spoken' || (!b.medium && b.visuals === 'none')))
    return ['speaker-notes', 'A presenter can explain the example aloud and leave time for a response.'];
  return ['brief', 'The explanation needs a readable account that stands on its own.'];
}

function inferMedium(b: Brief, format: Format): typeof media[number] {
  if (b.medium) return b.medium;
  if (b.delivery === 'async') return format === 'script' ? 'recorded' : 'written';
  if (format === 'deck' || b.visuals === 'project') return 'projected';
  if (['demo', 'workshop', 'discussion'].includes(format)) return 'interactive';
  if (format === 'speaker-notes' || format === 'script' ||
      (b.delivery === 'live' && ['reply', 'update'].includes(format))) return 'spoken';
  return 'written';
}

export function selectFormat(input: unknown) {
  const b = validateBrief(input);
  const [suggested, why] = fit(b);
  // Older briefs used walkthrough for a self-contained written artifact.
  const primary = b.requested === 'walkthrough' ? 'brief' : b.requested ?? suggested;
  const narrative = b.narrative ?? (b.requested === 'walkthrough' ? 'walkthrough' : byIntent[b.intent]);
  const medium = inferMedium(b, primary);
  const profile = primary === 'specification' ? 'functional-specification' : decisionProfile(b);
  const cautions: string[] = [];
  if (b.requested && primary !== suggested)
    cautions.push('Honor the requested format. ' + why);
  if (b.noSlides) cautions.push('Keep the session slide-free.');
  if (b.delivery !== 'live') cautions.push('Include context, evidence and next steps in the visible content.');
  if (b.familiarity !== 'familiar') cautions.push('Introduce unfamiliar terms and explain what prompted the work.');
  if (b.minutes && b.minutes <= 5) cautions.push('Protect time for one worked example and a response. Move optional detail to notes.');
  if (b.minutes) cautions.push('Fit the material and any discussion into ' + b.minutes + ' minutes.');
  if (profile === 'vendor-comparison') cautions.push('Keep the comparison within the original request. Omit invented buying rules.');
  else if (profile && profile !== 'functional-specification' && primary !== 'decision') cautions.push('Preserve decision evidence, risks and authority in the chosen format.');
  const workflow = primary === 'deck' ? 'deck' : primary === 'specification' || primary === 'decision' || primary === 'comparison' ? 'document' : 'editorial';
  return {
    editorial: depthPlan(profile),
    narrative, deliverable: primary, medium,
    primary, workflow, profile, explicit: Boolean(b.requested),
    intent: b.intent, role: b.role, familiarity: b.familiarity, detail: b.detail, visuals: b.visuals,
    reason: b.requested ? 'The user specified this format.' : why,
    originalAsk: b.originalAsk, audience: b.audience, outcome: b.outcome, delivery: b.delivery,
    assumptions: b.assumptions, cautions,
    plan: narratives[narrative] + ' ' + formats[primary],
    deliveryCheck: {
      spoken: 'Rehearse aloud with time for a response.',
      written: 'Check that a new reader can follow the reasoning independently.',
      projected: 'Check legibility from the back of the room.',
      interactive: 'Try the activity and check the fallback.',
      recorded: 'Check timing, captions and replay without a presenter.',
    }[medium],
    review: workflow === 'deck' ? 'Use the deck planning and rendered review workflow.'
      : primary === 'specification' ? 'Use document plan functional-specification. Audit traceability and verify the examples against the evidence.'
      : workflow === 'document' ? 'Use the decision profile and coordinated review before drafting.'
        : 'Check the sources. Ask a reader to reconstruct the point and next action. Test the actual delivery medium.',
  };
}
