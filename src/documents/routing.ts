import { parse, type DefaultTreeAdapterMap } from 'parse5';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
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
  return rules;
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

export function organizationPlan(key: string, rule: Organization) {
  const { reader, job, voice, audit, editorial, review } = plan(key);
  const sections = Object.hasOwn(rule.sections, key) ? rule.sections[key] : [];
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
    skill: rule.skill,
    template: rule.template,
    stylesheet: rule.stylesheet,
    stylesheetSHA256: digest(rule.stylesheet),
    sections,
    sectionIds: rule.sectionIds?.[key] ?? [],
    delivery: rule.delivery,
    instructions:
      'Use the organization template and its print workflow. Run document check on the HTML. Verify the PDF visually.',
  };
}

export function checkOrganization(source: string, path: string, rule: Organization, key?: string) {
  const stylesheet = rule.stylesheet.split(sep).pop()!;
  const classes = new Set<string>();
  const ids: string[] = [];
  let linked = false;
  function visit(node: DefaultTreeAdapterMap['node']) {
    if ('attrs' in node) {
      const attrs = Object.fromEntries(node.attrs.map((attr) => [attr.name, attr.value]));
      if (node.tagName === 'link' && attrs.rel === 'stylesheet' && attrs.href === stylesheet)
        linked = true;
      if (attrs.id) ids.push(attrs.id);
      for (const name of (attrs.class || '').split(/\s+/)) classes.add(name);
    }
    if ('childNodes' in node) node.childNodes.forEach(visit);
  }
  visit(parse(source));
  if (!source.includes(rule.name) || !linked || !rule.anchors.every((anchor) => classes.has(anchor)))
    throw Error('Expected the organization name, linked stylesheet and template landmarks');
  if (key) {
    plan(key);
    let last = -1;
    for (const id of rule.sectionIds?.[key] ?? []) {
      const index = ids.indexOf(id);
      if (index <= last || index !== ids.lastIndexOf(id))
        throw Error('Missing, duplicate or misplaced section: ' + id);
      last = index;
    }
  }
  if (digest(join(dirname(path), stylesheet)) !== digest(rule.stylesheet))
    throw Error('Stylesheet differs from the approved organization kit');
}
