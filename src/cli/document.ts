import { readCases, registerCases } from './spec-cases.js';
import { readBrief, selectFormat } from '../documents/format.js';
import { registerReview } from '../documents/review.js';
import type { Command } from 'commander';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { basename, dirname, extname, join } from 'node:path';
import { auditEditorial } from '../documents/editorial.js';
import { plan, profiles } from '../documents/profiles.js';
import {
  organization,
  organizations,
  organizationPlan,
  checkOrganization,
} from '../documents/routing.js';

export function registerDocuments(program: Command) {
  const command = program
    .command('document')
    .description('Plan, check, render and review decisions and functional specifications');
  registerReview(command);
  registerCases(command);
  command
    .command('plan <profile>')
    .description([...Object.keys(profiles), 'auto --brief <file>'].join(' | '))
    .option('--brief <file>', 'Verify format and select the document profile')
    .option('--template', 'Print the Markdown skeleton only')
    .option('--organization <name>', 'Use a configured organization template')
    .option('--context <path>', 'Project or destination directory', process.cwd())
    .action((key, options) => {
      if (key === 'auto' && !options.brief) throw Error('Supply --brief for automatic routing');
      const selection = options.brief ? selectFormat(readBrief(options.brief)) : undefined;
      const context = selection ? { formatContext: selection } : {};
      if (selection) {
        if (selection.workflow !== 'document' || !selection.profile)
          throw Error('Selected ' + selection.primary + '. ' + selection.reason);
        if (key !== 'auto' && key !== selection.profile)
          throw Error('The brief selects ' + selection.profile + '. Check the intended reader and decision.');
        key = selection.profile;
      }
      const rules = organizations();
      const rule = organization(rules, [options.context], '', options.organization);
      if (rule) {
        if (options.template) throw Error('Use the organization HTML template at ' + rule.template);
        console.log(JSON.stringify({ ...organizationPlan(key, rule), ...context }, null, 2));
        return;
      }
      const spec = plan(key);
      const configured = rules.map((r) => r.name);
      process.stdout.write(
        options.template ? spec.template : JSON.stringify({ ...spec, configured, ...context }, null, 2) + '\n',
      );
    });
  command
    .command('audit <source>')
    .description('Review editorial content only, independent of layout or organization settings')
    .requiredOption('--profile <profile>', 'Document profile')
    .option('--cases <file>', 'Compare functional rules with private preflight cases')
    .option('--strict', 'Block on human review prompts too')
    .option('--json', 'Return a machine-readable report')
    .action(async (source, options) => {
      const format = extname(source).toLowerCase();
      if (!['.md', '.html'].includes(format)) throw Error('Expected a .md or .html file');
      const text = await readFile(source, 'utf8');
      const report = auditEditorial(text, format === '.md' ? 'md' : 'html', options.profile, await readCases(options.cases));
      const blocked = report.errors > 0 || Boolean(options.strict && report.reviews);
      if (options.json) console.log(JSON.stringify({ ...report, blocked }));
      else {
        for (const f of report.findings)
          console.error(`[${f.severity}] ${f.rule} | ${f.location} | ${f.message}`);
        console.log(
          `Editorial review: ${report.verdict} (${report.errors} errors, ${report.reviews} review prompts). Verify sources separately.`,
        );
      }
      if (blocked) process.exitCode = 1;
    });
  for (const action of ['check', 'render']) {
    command
      .command(action + ' <source>')
      .description(
        action === 'check'
          ? 'Validate structure and layout or check organization HTML'
          : 'Write matching HTML and PDF beside the source',
      )
      .option('--profile <profile>', 'Validate the ordered organization section IDs for this profile')
      .option('--cases <file>', 'Compare functional rules with private preflight cases')
      .option('--strict', 'Require resolution of review prompts as well as errors')
      .option('--json', 'Return machine-readable editorial findings for check')
      .option('--kit <path>', 'Forge Brand kit with adjacent fonts directory')
      .option('--organization <name>', 'Use a configured organization template')
      .option('--out <directory>', 'Output directory for render')
      .action(async (source, options) => {
        const text = await readFile(source, 'utf8');
        const format = extname(source).toLowerCase();
        if (options.json && action !== 'check') throw Error('Use --json with document check.');
        const embedded = /^<!-- forge-document: ([a-z-]+) -->/.exec(text)?.[1];
        if (embedded && options.profile && embedded !== options.profile)
          throw Error('Profile differs from the document marker.');
        const key = options.profile || embedded;
        if (!key) throw Error('Supply --profile for HTML or a document marker in Markdown.');
        const dir = options.out || dirname(source);
        const rule = organization(
          organizations(),
          [source, dir, process.cwd()],
          text,
          options.organization,
        );
        if (rule) {
          if (action === 'render' || extname(source).toLowerCase() !== '.html')
            throw Error(
              'Use the approved HTML and print workflow in ' +
                rule.skill +
                ' then run document check on the HTML.',
            );
          checkOrganization(text, source, rule, key);
        } else if (format !== '.md') {
          throw Error('Expected a Markdown file or configured organization HTML.');
        }
        const report = auditEditorial(text, format === '.md' ? 'md' : 'html', key, await readCases(options.cases));
        const blocked = report.errors > 0 || (options.strict && report.reviews > 0);
        if (!options.json) {
          for (const f of report.findings)
            console.error(`[${f.severity}] ${f.rule} | ${f.location} | ${f.message}`);
        }
        if (blocked) {
          if (options.json) console.log(JSON.stringify({ ...report, blocked: true }));
          process.exitCode = 1;
          return;
        }
        if (!rule) {
          const { render } = await import('../documents/render.js');
          const output = await render(text, options.kit);
          if (action === 'render') {
            await mkdir(dir, { recursive: true });
            for (const type of ['html', 'pdf'] as const) {
              const target = join(dir, basename(source, extname(source)) + '.' + type);
              await writeFile(target, output[type]);
              console.log(target);
            }
          }
        }
        if (options.json) console.log(JSON.stringify({ ...report, blocked: false }));
        else if (action === 'check')
          console.log(
            'Automated checks complete. Verify the source claims and rendered pages manually.',
          );
      });
  }
}
