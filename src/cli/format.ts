import type { Command } from 'commander';
import { writeFileSync } from 'node:fs';
import { choices, readBrief, selectFormat } from '../documents/format.js';

export function registerFormat(program: Command) {
  const cmd = program.command('format').description('Choose narrative, deliverable and medium before planning content');
  cmd.command('init <file>').description('Create an unfilled format brief and show allowed values')
    .action(file => {
      const fields = ['intent', 'outcome', 'audience', 'role', 'familiarity', 'delivery', 'visuals', 'detail'];
      writeFileSync(file, JSON.stringify(Object.fromEntries(fields.map(k => [k, ''])), null, 2) + '\n',
        { flag: 'wx', mode: 0o600 });
      console.log(JSON.stringify(choices, null, 2));
    });
  cmd.command('select <file>').description('Read a JSON file or - for stdin. No drafting or provider calls.')
    .action(file => console.log(JSON.stringify(selectFormat(readBrief(file)), null, 2)))
    .addHelpText('after', '\n' + JSON.stringify(choices, null, 2) +
      '\nOptional fields: originalAsk, narrative, medium, requested, minutes, practice, noSlides, assumptions.');
}
