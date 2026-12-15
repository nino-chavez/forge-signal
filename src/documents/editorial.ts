import { checkCases } from './spec-cases.js';
import { auditSpecification, functional } from './specification.js';
import { firstRead } from './calibration.js';
import { reviewDecision } from './decision-review.js';
import { marked } from 'marked';
import { parse, type DefaultTreeAdapterMap } from 'parse5';
import { evidenceWarnings, profile } from './profiles.js';

type Node = DefaultTreeAdapterMap['node'];
type Element = DefaultTreeAdapterMap['element'];
type Finding = { severity: 'error' | 'review'; rule: string; location: string; message: string };

const tag = (node: Node) => ('tagName' in node ? node.tagName : '');
const attr = (el: Element, key: string) => el.attrs.find((a) => a.name === key)?.value;
const skip = new Set(['script', 'style', 'template', 'head', 'svg', 'noscript']);
const protectedTags = new Set(['code', 'pre', 'kbd', 'samp', 'blockquote', 'q']);
function children(node: Node): Node[] {
  if (!('childNodes' in node) || skip.has(tag(node))) return [];
  return node.childNodes.filter((child) => !('attrs' in child && attr(child, 'hidden') !== undefined));
}
function elements(node: Node, names: string[]): Element[] {
  return children(node).flatMap((child) => {
    if (!('tagName' in child) || protectedTags.has(child.tagName)) return [];
    return names.includes(child.tagName) ? [child] : elements(child, names);
  });
}
function read(node: Node, prose = false): string {
  if ('value' in node) return node.value;
  if (prose && protectedTags.has(tag(node))) return ' ';
  return children(node)
    .map((child) => read(child, prose))
    .join('');
}
const text = (node: Node, prose = false) => read(node, prose).replace(/\s+/g, ' ').trim();
const blank = (s: string) => /^(?:[-–—?]+|tbd|todo|to assign|to set|unknown|n\/?a)?$/i.test(s);
const sourceLink = (node: Node) =>
  elements(node, ['a']).some((link) => {
    try {
      const url = new URL(attr(link, 'href') || '');
      return /^https?:$/.test(url.protocol) && !/(^|\.)slack\.com$/i.test(url.hostname) && !!text(link);
    } catch {
      return false;
    }
  });

// Only links in an ordered source list count as numbered evidence. Steps and
// unrelated links elsewhere on the page must not satisfy a cell citation.
function sourceLists(doc: Node) {
  const lists: boolean[][] = [];
  let inSources = false;
  for (const el of elements(doc, ['h1', 'h2', 'h3', 'ol'])) {
    if (tag(el) !== 'ol') inSources = /\b(sources|references|vendor documentation)\b/i.test(text(el));
    else if (inSources && (!attr(el, 'start') || attr(el, 'start') === '1'))
      lists.push(elements(el, ['li']).map((item) => !attr(item, 'value') && sourceLink(item)));
  }
  return lists;
}

export function auditEditorial(input: string, format: 'html' | 'md', key: string, cases?: unknown) {
  if (cases !== undefined && key !== functional) throw Error('--cases requires functional-specification.');
  profile(key);
  const doc = parse(format === 'md' ? marked.parse(input, { async: false }) : input);
  const findings: Finding[] = [];
  const add = (rule: string, location: string, message: string, severity: Finding['severity'] = 'error') =>
    findings.push({ severity, rule, location, message });
  const lists = sourceLists(doc);
  const labels = new Set<string>();
  let comparisons = 0,
    risks = 0;
  const comparison = key === 'vendor-comparison';
  const vendor = comparison || key === 'vendor-selection';

  for (const link of elements(doc, ['a'])) {
    const href = attr(link, 'href')?.trim() || '';
    const label = text(link);
    if (/^slack:|^(?:https?:)?\/\/(?:[\w-]+\.)*slack\.com(?=[:/?#]|$)/i.test(href))
      add('source.chat', 'Link · ' + label.slice(0, 65),
        'Summarize the request in the document. Replace the conversation link with durable evidence or remove it.', 'review');
    if (/^(?:click here|here|this link|the thread|this thread|see above)$/i.test(label))
      add('source.label', 'Link · ' + label, 'Name the source and explain what it supports.', 'review');
  }

  const prose = elements(doc, [
    'h1',
    'h2',
    'h3',
    'h4',
    'li',
    'p',
    'td',
    'th',
    'caption',
    'dt',
    'dd',
    'figcaption',
  ]);
  if (!prose.length) add('document.empty', 'document', 'Supply readable decision content.');
  // Structural signals prompt a reader check. A matching word cannot prove the reasoning.
  const cells = new Set(
    elements(doc, ['td', 'th']).flatMap((cell) => [cell, ...elements(cell, ['li', 'p'])]),
  );
  const words = (el: Node) => text(el).split(/\s+/).filter(Boolean).length;
  const density = {
    words: prose.reduce((sum, el) => sum + words(el), 0),
    tables: elements(doc, ['table']).length,
    longestCell: elements(doc, ['td']).reduce((max, el) => Math.max(max, words(el)), 0),
  };
  if (comparison) {
    if (density.words > firstRead.maxWords)
      add('depth.length', 'Document', firstRead.guidance, 'review');
    if (density.tables > firstRead.maxTables)
      add('depth.tables', 'Document', 'Keep one comparison table unless another serves a distinct reader question.', 'review');
    if (density.longestCell > firstRead.maxCellWords)
      add('density.cell', 'Table', 'Shorten long cells. Put shared explanations outside the table.', 'review');
  }
  if (vendor && prose.length) {
    const opening = prose.find(
      (el) =>
        tag(el) === 'p' &&
        !cells.has(el) &&
        !/\bcover__(eyebrow|label|value|footnote)\b/.test(attr(el, 'class') || '') &&
        text(el, true),
    );
    const lead = opening ? text(opening, true) : '';
    if (
      !lead ||
      /^(?:(?:we|i) (?:recommend|propose|should)|recommendation\b|choose|pick|ask|select|approve|buy)\b/i.test(
        lead,
      ) ||
      !/\b(asked|asks|wants?|needs?|requested|requests|must|decid\w+|decision|seeks?|cannot|problem|requires?|evaluat\w+|consider\w+|choosing|comparing)\b/i.test(
        lead,
      )
    )
      add(
        'opening.context',
        'Opening',
        'Identify who asked, the question and why it matters before giving advice.',
        'review',
      );
  }
  for (const [i, block] of prose.entries()) {
    const s = text(block, true)
      .replace(/https?:\/\/\S+/g, '')
      .replace(/“[^”]+”|"[^"]+"/g, '');
    const at = 'Block ' + (i + 1) + ' · ' + s.slice(0, 65);
    if (
      /^h[1-4]$/.test(tag(block)) &&
      /^(?:\d+\.?\s*)?how to (?:read|use) (?:this|the) (?:document|brief|report)\b/i.test(s)
    )
      add(
        'opening.navigation',
        at,
        'Remove boilerplate reading instructions. Keep navigation only for a specific reader task.',
        'review',
      );
    if (/\bslack\.com\/(?:archives|app_redirect|client)\b/i.test(text(block, true)))
      add('source.chat', at, 'Replace the raw conversation URL with a self-contained summary.', 'review');
    if (!s) continue;
    // These cues invite a scope check. Only the request and evidence can establish a commitment.
    if (/\b(?:as (?:previously )?(?:discussed|mentioned|agreed)|per (?:our|the) (?:chat|thread|conversation)|see (?:the )?(?:thread|above|below) for (?:details|context))\b/i.test(s))
      add('reader.context', at, 'State the relevant fact here so a reader can follow without the conversation.', 'review');
    if (/\b(?:offers? (?:qualif\w*|pass\w*|meet\w*)|qualifying offers?|required checks?|the agreed limits?|appropriate stakeholders|the usual process)\b/i.test(s))
      add('writing.specificity', at, 'Name the product, proposal, person or check. Explain what qualifies and who set that condition.', 'review');
    for (const sentence of s.split(/(?<=[.!?])\s+/)) {
      if (/\?$/.test(sentence) || /^(?:example|illustration|for example|we propose|we suggest)\b/i.test(sentence)) continue;
      if (/\b(?:the (?:approved |agreed |first[- ]year |project |client.s )?(?:budget|deadline|approver|tie[- ]?break(?:er)?|tie rule)|within budget|mandatory (?:trial|pilot|demo)|must (?:pass|approve|complete|sign off)|approved requirements?)\b/i.test(sentence))
        add('scope.commitment', at, 'Trace the obligation, authority or limit to the request or a dated record. Remove it if invented. Label a proposal explicitly.', 'review');
      if (comparison && /\b(?:qualif(?:y|ies|ying)|purchase approval|award the contract|rank the (?:vendors|offers)|select the (?:winner|lowest)|acceptance criteria|tie[- ]?break(?:er)?)\b/i.test(sentence))
        add('scope.purchase', at, 'Does the request authorize supplier selection? Keep a first assessment within the question asked.', 'review');
    }
    if (!cells.has(block) && /\[\s*\d+(?:\s*[,–-]\s*\d+)*\s*\]/.test(s))
      add(
        'evidence.prose',
        at,
        'Name the evidence in the sentence and link its descriptive title. Reserve numbered citations for tables.',
      );
    if (/[;—–]/.test(s))
      add('writing.punctuation', at, 'Split the sentence or use a plain hyphen for a range.');
    if (
      /\b(?:TODO|TBD|FIXME)\b|\[(?:Draft|Title|Takeaway|Comparison|Requester and question|Requester, problem, stakes and decision)\]/i.test(
        s,
      )
    )
      add('writing.placeholder', at, 'Name the open question and who will resolve it.');
    if (/\b(?:best.in.class|game.chang(?:ing|er)|seamless(?:ly)?|obviously|guaranteed)\b/i.test(s))
      add('writing.precision', at, 'Replace the assertion with an observable outcome.', 'review');
    for (const warning of evidenceWarnings(s)) add('evidence.scope', at, warning, 'review');
  }

  for (const [n, table] of elements(doc, ['table']).entries()) {
    const rows = elements(table, ['tr']).map((row) => elements(row, ['td', 'th']));
    const headers = (rows.shift() || []).map((cell) => text(cell));
    const at = 'Table ' + (n + 1);
    const risk = headers.findIndex((h) => /^(risk|risk event|condition|scenario)$/i.test(h));
    const compare =
      /^(criterion|criteria|capability|feature|measure|factor|decision factor|requirement)$/i.test(
        headers[0] || '',
      );
    if (comparison && compare && rows.length > firstRead.maxCriteria)
      add('depth.criteria', at, 'Prioritize up to four differences that change the answer. Explain exceptions.', 'review');
    if (risk < 0 && !compare) continue;
    if (risk < 0 && (!vendor || (headers.length === 2 && /evidence|settles|check|pass/i.test(headers[1]))))
      continue;
    if (rows.some((row) => row.some((cell) => attr(cell, 'colspan') || attr(cell, 'rowspan'))))
      add('table.span', at, 'Keep one unmerged cell for each field.');
    if (
      !rows.length ||
      rows.some((row) => row.length !== headers.length || row.some((cell) => blank(text(cell))))
    )
      add('table.incomplete', at, 'Fill every cell. Label open questions with the next verification step.');
    if (risk >= 0) {
      risks++;
      for (const [field, re] of [
        ['impact', /impact|consequence|effect/i],
        ['mitigation', /mitigat|response|action|what we will do/i],
        ['owner', /owner|lead|responsible/i],
        ['checkpoint', /checkpoint|when|due|needed by|review point/i],
      ] as const)
        if (!headers.some((h) => re.test(h)))
          add('risk.' + field, at, 'Add the missing column: ' + field + '.');
      for (const [i, row] of rows.entries()) {
        const s = row[risk] && text(row[risk]);
        if (s && !/^(if |when |risk of |observed\b|confirmed\b|possible\b)/i.test(s))
          add(
            'risk.condition',
            at + ' row ' + (i + 1),
            'Use a conditional scenario, or label and source an observation.',
            'review',
          );
        if (/^(observed|confirmed)\b/i.test(s) && !sourceLink(row[risk]))
          add('risk.observation', at + ' row ' + (i + 1), 'Link the observed condition to its record.');
      }
      continue;
    }
    comparisons++;
    const normalized = headers.map((h) => h.toLowerCase());
    if (headers.length < 3 || headers.some(blank) || new Set(normalized).size !== headers.length)
      add('comparison.columns', at, 'Use a criterion and at least two distinct named suppliers.');
    for (const [i, row] of rows.entries()) {
      const label = row[0] ? text(row[0]) : '';
      const location = at + ' row ' + (i + 1) + ' · ' + label;
      if (labels.has(label.toLowerCase())) add('comparison.duplicate', location, 'Use each criterion once.');
      labels.add(label.toLowerCase());
      const periods = new Set<string>();
      const currencies = new Set<string>();
      for (const [j, cell] of row.entries()) {
        if (!j) continue;
        const s = text(cell);
        const where = location + ' / ' + headers[j];
        const refs = [...s.matchAll(/\[(\d+(?:\s*,\s*\d+)*)\]/g)].flatMap((m) => m[1].split(',').map(Number));
        if (refs.some((ref) => lists.length !== 1 || !lists[0][ref - 1]))
          add('evidence.reference', where, 'Resolve the numbered reference to a linked source.');
        const open =
          /^(?:open|unknown|pending)\s*[.:]\s*(?:ask|check|confirm|verify|test|request|obtain|compare|collect|measure|schedule|clarify|validate|inspect|review|identify)\b/i.test(
            s,
          );
        if (open && /[.!?]\s+\S/.test(s.replace(/^[^.:]+[.:]/, '')))
          add(
            'evidence.mixed',
            where,
            'Keep the verification action separate from factual claims.',
            'review',
          );
        const failed = /^(fail(?:ed)?|unsupported)\b/i.test(s);
        if (!sourceLink(cell) && !refs.length && !open)
          add(
            'evidence.cell',
            where,
            'Cite this supplier’s evidence or mark Open with the verification step.',
          );
        if (
          failed &&
          (!/\b(expected|criterion|requirement)\b/i.test(s) || !/\b(observed|actual|measured)\b/i.test(s))
        )
          add('evidence.failure', where, 'State the agreed expectation and observed mismatch.');
        if (/[$€£]|\b(?:USD|EUR|GBP)\b/.test(s)) {
          const currency = s.match(/\b(USD|EUR|GBP)\b/i)?.[1]?.toUpperCase() ?? s.match(/[$€£]/)?.[0];
          if (currency) currencies.add(currency);
          if (/month|\/mo\b/i.test(s)) periods.add('month');
          else if (/annual|year|\/yr\b/i.test(s)) periods.add('year');
          else if (!/month|annual|year|one.time/i.test(label))
            add('comparison.period', where, 'Specify the pricing period.', 'review');
        }
      }
      if (currencies.size > 1)
        add(
          'comparison.currency',
          location,
          'Confirm a common currency and record any exchange rate.',
          'review',
        );
      if (periods.size > 1) add('comparison.units', location, 'Normalize prices to the same billing period.');
    }
  }
  if (vendor && comparisons) {
    const passages = elements(doc, ['h1', 'h2', 'h3', 'p', 'li', 'tr']).map((el) => ({
      kind: tag(el),
      prose:
        tag(el) === 'tr'
          ? elements(el, ['td', 'th'])
              .map((c) => text(c, true))
              .join(' ')
          : text(el, true),
    }));
    reviewDecision(passages, add, !comparison);
  }
  if (vendor && !comparisons)
    add('comparison.missing', 'document', 'Add a Criterion table with supplier columns.');
  if ((key === 'vendor-selection' || key === 'solution-plan') && !risks)
    add('risk.missing', 'document', 'Add the risk register.');
  const trace = key === functional ? auditSpecification(
    elements(doc, ['h1','h2','h3','h4','p','li']).map(el => ({
      kind: tag(el), prose: text(el, true),
      links: elements(el, ['a']).flatMap(a => {
        const href = attr(a, 'href')?.trim();
        if (!href || !text(a) || /^(?:https?:|here$|click here$|this link$)/i.test(text(a)) || !/^https?:\/\//i.test(href)) return [];
        try {
          return /(^|\.)slack\.com$/i.test(new URL(href).hostname) ? [] : [href];
        } catch { return []; }
      }),
    })), add) : undefined;
  if (trace && /\[(?:Actor, goal and trigger|Included behavior and boundaries|Worked example and assumptions|Decision name|initial state|action|changed condition|observable result|different observable result)\]/.test(input))
    add('spec.placeholder', 'Document', 'Replace the specification template fields.');
  const checked = cases === undefined ? undefined : checkCases(cases, add, trace);
  const errors = findings.filter((f) => f.severity === 'error').length;
  return {
    profile: key,
    density,
    ...(trace ? { trace, caseReview: {
      checked: checked ?? [],
      outsideCaseFile: trace.filter(r => !checked?.includes(r.id)).map(r => r.id),
      sourceVerification: 'manual',
    } } : {}),
    verdict: errors ? 'revise' : findings.length ? 'review' : 'pass',
    errors,
    reviews: findings.length - errors,
    findings,
  };
}
