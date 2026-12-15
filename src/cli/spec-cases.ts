import type { Command } from 'commander';
import { readFile } from 'node:fs/promises';
import { caseExample, checkCases } from '../documents/spec-cases.js';

export async function readCases(file?: string): Promise<unknown> {
  return file === undefined ? undefined : JSON.parse(await readFile(file, 'utf8'));
}

export function registerCases(command: Command) {
  command.command('preflight [file]')
    .description('Check private functional spec examples before drafting')
    .option('--template', 'Print a fictional example as JSON')
    .action(async (file, options) => {
      if (options.template && !file) return console.log(JSON.stringify(caseExample, null, 2));
      if (!file || options.template) throw Error('Supply either a case file or --template.');
      const findings: { rule: string; location: string; message: string }[] = [];
      const checked = checkCases(await readCases(file), (rule, location, message) =>
        findings.push({ rule, location, message }));
      const blocked = findings.length > 0;
      console.log(JSON.stringify({ checked, findings, blocked }, null, 2));
      if (blocked) process.exitCode = 1;
    });
}
