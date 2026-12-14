import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const read = (file) => readFile(file, 'utf8');
const licenses = await Promise.all(
  [
    'LICENSE',
    'node_modules/marked/LICENSE.md',
    'node_modules/parse5/LICENSE',
    'node_modules/entities/LICENSE',
  ].map(async (file) => file + '\n' + (await read(file))),
);
const result = await build({
  entryPoints: ['tools/decision-review/app.js'],
  bundle: true,
  platform: 'browser',
  write: false,
  loader: { '.md': 'text' },
  minify: true,
});
const html = (await read('tools/decision-review/index.html'))
  .replace('LICENSES', () => licenses.join('\n\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;'))
  .replace('PROGRAM', () => result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));
await mkdir('output', { recursive: true });
await writeFile('output/decision-review.html', html);
