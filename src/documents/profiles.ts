import { functional, guidance, starter } from './specification.js';
import { depthPlan, firstRead } from './calibration.js';
import { marked, type Token } from 'marked';

// Each page is a reader task, with an ordered set of required section headings.
export const profiles = {
  [functional]: {
    guide: 'documentation',
    reader: 'Product, engineering and quality teams implementing observable behavior',
    job: 'Trace each rule from evidence or an open question to a testable result.',
    pages: [['Behavior', 'Scope', 'Functional rules'], ['Verification', 'Acceptance tests', 'Exceptions and decisions']],
  },
  'vendor-comparison': {
    guide: 'internal-strategy',
    reader: 'Someone seeking a first assessment of suppliers',
    job: 'Answer the original question. Compare documented differences, disclose relationships and leave unsupported claims open.',
    pages: [['Comparison', 'Our assessment', 'What the evidence shows']],
  },
  'vendor-selection': {
    guide: 'internal-strategy',
    reader: 'Internal team evaluating suppliers',
    job: 'Compare options before committing. Disclose partnerships and apply identical criteria.',
    pages: [
      ['Decision', 'Recommendation', 'What would change the choice', 'Next steps'],
      ['Comparison', 'Questions for the vendors', 'Year-one cost'],
      ['Validation', 'Acceptance checks', 'Risks', 'How to decide'],
    ],
  },
  'solution-plan': {
    guide: 'internal-strategy',
    reader: 'Internal team deciding what to do',
    job: 'Recommend an approach. Explain the benefit, trade-off and risk of each option.',
    pages: [
      ['Proposal', 'Options', 'Recommendation'],
      ['Delivery', 'Risks and mitigations', 'Open questions', 'Next steps'],
    ],
  },
  adr: {
    guide: 'solution-architecture',
    reader: 'Engineers implementing or reviewing a technical decision',
    job: 'Record a specific technical choice, its status and consequences. Label unresolved assumptions.',
    pages: [
      ['Decision', 'Context', 'Decision', 'Alternatives'],
      ['Implementation', 'Consequences', 'Verification', 'Rollback'],
    ],
  },
  'client-recommendation': {
    guide: 'executive-advisory',
    reader: 'Client sponsor choosing a course of action',
    job: 'Lead with the business outcome. Explain the cost, risk and decision requested.',
    pages: [
      ['Recommendation', 'Business impact', 'Decision requested'],
      ['Evidence', 'Options', 'Risks', 'Next steps'],
    ],
  },
} as const;

export function profile(key: string) {
  if (!Object.hasOwn(profiles, key)) throw Error('Choose ' + Object.keys(profiles).join(', '));
  return profiles[key as keyof typeof profiles];
}

export function plan(key: string) {
  const { guide, reader, job, pages } = profile(key);
  if (key === functional) return {
    profile: key, reader, job, voice: 'docs/voice/documentation-voice.md',
    audit: 'docs/guides/functional-specifications.md', editorial: 'docs/guides/functional-specifications.md',
    layout: 'functional-specification/v1', review: guidance,
    template: [
      '<!-- forge-document: functional-specification -->', '# [Title]', '[Actor, goal and trigger]',
      '## Scope', '[Included behavior and boundaries]', '## Functional rules', starter.rule,
      '---', '# Verification', '[Worked example and assumptions]', '## Acceptance tests',
      starter.test, '## Exceptions and decisions', starter.exception,
    ].join('\n\n') + '\n',
  };
  const template = pages
    .map(([label, ...sections], i) =>
      [
        '# ' + (i ? label : '[Title]'),
        key === 'vendor-comparison' ? '[Requester and question]' : key === 'vendor-selection' && !i ? '[Requester, problem, stakes and decision]' : '[Takeaway]',
        ...(key === 'vendor-selection' && i === 1 ? ['[Comparison]'] : []),
        ...sections.flatMap((section) => [
          '## ' + section,
          section === 'What the evidence shows' ? '[Comparison]' : section.startsWith('Risks') ? '[Risk register]' : '[Draft]',
        ]),
      ].join('\n\n'),
    )
    .join('\n\n---\n\n');
  return {
    profile: key,
    reader,
    job,
    voice: 'docs/voice/' + guide + '-voice.md',
    audit: 'docs/voice/document-quality-audit.md',
    editorial: 'docs/guides/editorial-review.md',
    layout: 'decision-brief/v1',
    review: [
      depthPlan(key).guidance,
      'Before drafting, run document review route. Follow docs/guides/coordinated-review.md for escalation and blind handoff.',
      'Record the original ask, later changes, intended reader and confirmed constraints in the private brief. Check every section against that scope.',
      'Introduce the requester, question and stakes before advice. Define unfamiliar terms and replace vague labels. Use durable sources instead of chat links.',
      'Read the opening without the brief. Explain the point and action, then check against the original request. Remove invented requirements and label examples.',
      ...(key === 'vendor-comparison' ? [...firstRead.questions, 'Keep this an assessment. Omit procurement steps, mandatory trials, scoring and budget assumptions.'] : []),
      'Omit reading instructions and optional contents unless navigation needs them. Use descriptive links in prose.',
      'Read the complete render as a newcomer. Blind reviews include every page, cover through sources.',
      ...(key === 'vendor-selection'
        ? [
            'Check claim scope against the actual source. A relationship earns no preference without a verified buyer benefit.',
            'State an action for each case in a sentence or row: only one qualifies, both qualify, neither qualifies, required evidence remains open.',
            'Combine related tasks and inspect sparse continuation pages. A longer brief needs a reader reason.',
          ]
        : []),
      'Link factual claims to evidence. Label proposals, assumptions and illustrative numbers.',
      'Missing evidence stays open. Only observed mismatches against agreed criteria count as failures.',
      'Use one criterion per row. Give every supplier cell a direct link, a numbered source or Open with a verification step.',
      ...(key === 'vendor-comparison' ? [] : ['Record each conditional risk, impact, mitigation, proposed or confirmed owner and checkpoint.']),
      'Run document check with --strict and the issuer writing check. Resolve findings before release.',
      'Show the arithmetic. Use a table for comparisons. Verify layout and links in both outputs.',
    ],
    template: '<!-- forge-document: ' + key + ' -->\n' + template + '\n',
  };
}

export type Run = { text: string; bold?: boolean; href?: string };
export type Block =
  | { kind: 'title' | 'lead' | 'section' | 'body'; runs: Run[] }
  | { kind: 'table'; rows: Run[][][] };
export type Page = { label: string; blocks: Block[] };

function inline(tokens: Token[] = [], style: Omit<Run, 'text'> = {}): Run[] {
  return tokens.flatMap((t): Run[] => {
    switch (t.type) {
      case 'text':
      case 'escape':
        return [{ ...style, text: t.text.replace(/\s+/g, ' ') }];
      case 'strong':
        return inline(t.tokens, { ...style, bold: true });
      case 'link':
        if (!/^https?:\/\//i.test(t.href)) throw Error('Use absolute HTTP(S) source links');
        return inline(t.tokens, { ...style, href: new URL(t.href).href });
      default:
        throw Error('Unsupported inline Markdown: ' + t.type);
    }
  });
}

export function parseDocument(source: string) {
  const match = /^<!-- forge-document: ([a-z-]+) -->\r?\n/.exec(source);
  if (!match) throw Error('Missing document profile. Start with forge document plan <profile>.');
  const key = match[1];
  const spec = profile(key);
  const body = source.slice(match[0].length);
  if (/\[(Title|Takeaway|Draft|Comparison|Requester and question|Risk register)\]/.test(body))
    throw Error('Complete the draft placeholders');
  const parts = body.split(/\r?\n---\r?\n/);
  if (parts.length !== spec.pages.length)
    throw Error('Expected ' + spec.pages.length + ' pages separated by ---');
  const pages: Page[] = parts.map((part, index) => {
    const [label, ...sections] = spec.pages[index];
    const blocks: Block[] = [];
    let section = 0;
    for (const t of marked.lexer(part.trim())) {
      if (t.type === 'space') continue;
      if (t.type === 'heading' && t.depth === 1 && !blocks.length) {
        blocks.push({ kind: 'title', runs: inline(t.tokens) });
      } else if (t.type === 'heading' && t.depth === 2) {
        if (blocks.at(-1)?.kind === 'section' || t.text !== sections[section++])
          throw Error(label + ': supply content under these headings in order: ' + sections.join(', '));
        blocks.push({ kind: 'section', runs: inline(t.tokens) });
      } else if (t.type === 'paragraph') {
        blocks.push({ kind: blocks.length === 1 ? 'lead' : 'body', runs: inline(t.tokens) });
      } else if (t.type === 'table' && t.header.length >= 2 && t.header.length <= 5 && t.rows.length) {
        const rows = [t.header, ...t.rows].map((row) =>
          row.map((cell: { tokens: Token[] }) => inline(cell.tokens)),
        );
        blocks.push({ kind: 'table', rows });
      } else throw Error(label + ': unsupported block ' + t.type);
    }
    if (
      blocks[0]?.kind !== 'title' ||
      blocks[1]?.kind !== 'lead' ||
      section !== sections.length ||
      blocks.at(-1)?.kind === 'section'
    )
      throw Error(label + ': expected title, takeaway and populated sections: ' + sections.join(', '));
    if ((key === 'vendor-selection' && index === 1) || key === 'vendor-comparison') {
      const table = blocks.find((b) => b.kind === 'table');
      if (!table || table.rows[0].length < 3)
        throw Error('Include a criterion column and at least two vendor columns in the comparison');
    }
    return { label, blocks };
  });
  return { key, pages };
}

// Editorial prompts only. A vendor may genuinely lack a capability.
export function evidenceWarnings(source: string) {
  const plain = source
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(?:p|td|li|th)>/gi, '|')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ');
  const claims =
    /\b(?:neither (?:vendor|tool|platform|provider|supplier) (?:offers|supports|provides|can|has shown|has demonstrated)|no supported (?:install|integration)|(?:does not|doesn't|cannot) support|unknown until)\b[^.!?|]{0,105}/gi;
  // A missing document does not establish that an event never happened.
  // Flag universal negatives for a scoped source check, including table captions.
  const absence =
    /\b(?:(?:no one|nobody) has (?:yet |ever )?(?:shown|demonstrated|tested|installed|run)|we (?:have not|haven't|never) (?:run|installed|tested) (?:either|any|both)|no (?:independent |working |negotiated |verified |documented )?(?:test results?|trials?|integrations?|installations?|agreements?|quotes?)\b[^.!?|]{0,90}?\bexist(?:s)?)\b[^.!?|]{0,90}/gi;
  return [...new Set([...(plain.match(claims) || []), ...(plain.match(absence) || [])])].map(
    (claim) => 'Evidence review: confirm the scope and source, or mark open: ' + claim.trim(),
  );
}
