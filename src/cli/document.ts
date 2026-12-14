import type { Command } from 'commander';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { basename, dirname, extname, join } from 'node:path';
import { plan, profiles, evidenceWarnings } from '../documents/profiles.js';
import {
  organization,
  organizations,
  organizationPlan,
  checkOrganization,
} from '../documents/routing.js';

export function registerDocuments(program: Command) {
  const command = program
    .command('document')
    .description('Plan, check and render decision documents without an AI provider');
  command
    .command('plan <profile>')
    .description(Object.keys(profiles).join(' | '))
    .option('--template', 'Print the Markdown skeleton only')
    .option('--organization <name>', 'Use a configured organization template')
    .option('--context <path>', 'Project or destination directory', process.cwd())
    .action((key, options) => {
      const rules = organizations();
      const rule = organization(rules, [options.context], '', options.organization);
      if (rule) {
        if (options.template) throw Error('Use the organization HTML template at ' + rule.template);
        console.log(JSON.stringify(organizationPlan(key, rule), null, 2));
        return;
      }
      const spec = plan(key);
      const configured = rules.map((r) => r.name);
      process.stdout.write(
        options.template ? spec.template : JSON.stringify({ ...spec, configured }, null, 2) + '\n',
      );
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
      .option('--kit <path>', 'Forge Brand kit with adjacent fonts directory')
      .option('--organization <name>', 'Use a configured organization template')
      .option('--out <directory>', 'Output directory for render')
      .action(async (source, options) => {
        const text = await readFile(source, 'utf8');
        for (const warning of evidenceWarnings(text)) console.warn(warning);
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
          checkOrganization(text, source, rule, options.profile);
          console.log(
            'Organization landmarks and stylesheet match. Check voice, pagination, fonts and evidence separately.',
          );
          return;
        }
        if (extname(source).toLowerCase() !== '.md') throw Error('Expected a Markdown file (.md)');
        const { render } = await import('../documents/render.js');
        const output = await render(text, options.kit);
        if (action === 'render') {
          await mkdir(dir, { recursive: true });
          for (const type of ['html', 'pdf'] as const) {
            const target = join(dir, basename(source, extname(source)) + '.' + type);
            await writeFile(target, output[type]);
            console.log(target);
          }
        } else
          console.log(
            'Structure and page fit passed. Review sources, voice and rendered pages separately.',
          );
      });
  }
}
