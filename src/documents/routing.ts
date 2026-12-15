import { parse, type DefaultTreeAdapterMap } from 'parse5';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { starter, functional } from './specification.js';
import { plan } from './profiles.js';

export interface Organization {
  name: string;
  root: string;
  skill: string;
  stylesheet: string;
  template: string;
  anchors: string[];
  sectionIds?: Record<string, string[]>;
  delivery: string;
  sections: Record<string, string[]>;
}

function versionOrder(a: string, b: string) {
  const parts = (v: string) => v.split(/[.-]/).map((p) => (/^\d+$/.test(p) ? Number(p) : p));
  const x = parts(a), y = parts(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (x[i] === y[i]) continue;
    if (x[i] === undefined) return -1;
    if (y[i] === undefined) return 1;
    if (typeof x[i] === 'number' && typeof y[i] === 'number') return (x[i] as number) - (y[i] as number);
    return String(x[i]) < String(y[i]) ? -1 : 1;
  }
  return 0;
}

// A path segment of exactly `*` stands for an installed version folder, such as a
// plugin cache that keeps one folder per release. It resolves to the highest version
// that contains the rest of the path, so a plugin update does not break the rule.
export function resolveVersioned(path: string): string {
  const at = path.split(sep).indexOf('*');
  if (at < 0) return path;
  const segments = path.split(sep);
  const parent = segments.slice(0, at).join(sep) || sep;
  const rest = segments.slice(at + 1);
  const found: string | undefined = (existsSync(parent) ? readdirSync(parent) : [])
    .filter((name) => !name.startsWith('.'))
    .sort(versionOrder)
    .reverse()
    .map((name): string => resolveVersioned(join(parent, name, ...rest)))
    .find((candidate) => existsSync(candidate));
  if (!found) throw Error('No installed version under ' + parent + ' contains ' + join(...rest));
  return found;
}

const configFile = fileURLToPath(new URL('../../.forge/documents.json', import.meta.url));
export function organizations(file = configFile): Organization[] {
  if (!existsSync(file)) return [];
  const rules: Organization[] = JSON.parse(readFileSync(file, 'utf8'));
  if (
    !Array.isArray(rules) ||
    rules.some(
      (rule) =>
        !rule.name ||
        !rule.root ||
        !rule.skill ||
        !rule.stylesheet ||
        !rule.template ||
        !Array.isArray(rule.anchors) ||
        !rule.sections,
    )
  )
    throw Error('Invalid organization rules in ' + file);
  return rules.map((rule) => ({
    ...rule,
    skill: resolveVersioned(rule.skill),
    stylesheet: resolveVersioned(rule.stylesheet),
    template: resolveVersioned(rule.template),
  }));
}

export function organization(rules: Organization[], paths: string[], text = '', requested?: string) {
  const matches = rules.filter((rule) => {
    const name = rule.name.toLowerCase();
    if (requested) return requested.toLowerCase() === name;
    return (
      text.toLowerCase().includes(name) ||
      paths.some((path) => (resolve(path) + sep).startsWith(resolve(rule.root) + sep))
    );
  });
  if (matches.length > 1 || (requested && !matches.length))
    throw Error('Specify a single configured organization with --organization');
  return matches[0];
}

function digest(path: string) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

// Existing issuer kits may predate the comparison profile. Never inherit purchase sections.
function sectionIds(rule: Organization, key: string) {
  return rule.sectionIds?.[key] ?? (key === 'vendor-comparison' ? ['context', 'what-we-know'] : []);
}

export function organizationPlan(key: string, rule: Organization) {
  const { reader, job, voice, audit, editorial, review } = plan(key);
  const sections = Object.hasOwn(rule.sections, key) ? rule.sections[key] :
    key === 'functional-specification' ? ['Scope', 'Functional rules', 'Acceptance tests', 'Exceptions and decisions'] :
    key === 'vendor-comparison' ? ['Request and assessment', 'Comparison with sources'] : [];
  return {
    profile: key,
    reader,
    job,
    voice,
    audit,
    editorial,
    review,
    organization: rule.name,
    layout: 'organization-html',
    ...(key === functional ? { ruleTemplateHTML: marked.parse(Object.values(starter).join('\n\n'), { async: false }) } : {}),
    skill: rule.skill,
    template: rule.template,
    stylesheet: rule.stylesheet,
    stylesheetSHA256: digest(rule.stylesheet),
    sections,
    sectionIds: sectionIds(rule, key),
    delivery: rule.delivery,
    instructions:
      'Use the organization template and its print workflow. Run document check on the HTML. Verify the PDF visually.',
  };
}

export function checkOrganization(source: string, path: string, rule: Organization, key?: string) {
  const stylesheet = rule.stylesheet.split(sep).pop()!;
  const classes = new Set<string>();
  const ids: string[] = [];
  let linked = false, embedded = false;
  function visit(node: DefaultTreeAdapterMap['node']) {
    if ('attrs' in node) {
      const attrs = Object.fromEntries(node.attrs.map((attr) => [attr.name, attr.value]));
      if (node.tagName === 'link' && attrs.rel === 'stylesheet' && attrs.href === stylesheet)
        linked = true;
      if (key === 'functional-specification' && node.tagName === 'style' && !attrs.media &&
          node.childNodes.some(c => 'value' in c && c.value === readFileSync(rule.stylesheet, 'utf8')))
        embedded = true;
      if (attrs.id) ids.push(attrs.id);
      for (const name of (attrs.class || '').split(/\s+/)) classes.add(name);
    }
    if ('childNodes' in node) node.childNodes.forEach(visit);
  }
  visit(parse(source));
  if (!source.includes(rule.name) || (!linked && !embedded) || !rule.anchors.every((anchor) => classes.has(anchor)))
    throw Error('Expected the organization name, linked stylesheet and template landmarks');
  if (key) {
    plan(key);
    let last = -1;
    for (const id of sectionIds(rule, key)) {
      const index = ids.indexOf(id);
      if (index <= last || index !== ids.lastIndexOf(id))
        throw Error('Missing, duplicate or misplaced section: ' + id);
      last = index;
    }
  }
  if (linked && digest(join(dirname(path), stylesheet)) !== digest(rule.stylesheet))
    throw Error('Stylesheet differs from the approved organization kit');
}
