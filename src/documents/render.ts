import PDFDocument from 'pdfkit';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { parseDocument, type Run } from './profiles.js';

const require = createRequire(import.meta.url);
function bundled(family: string, weight: number) {
  return readFileSync(
    require.resolve(`@fontsource/${family}/files/${family}-latin-${weight}-normal.woff`),
  );
}

function theme(kitPath?: string) {
  if (!kitPath)
    return {
      accent: '#3344a4',
      display: bundled('source-serif-4', 400),
      body: bundled('source-sans-3', 400),
      bold: bundled('source-sans-3', 700),
    };
  const root = dirname(kitPath);
  const kit = JSON.parse(readFileSync(kitPath, 'utf8'));
  const accent = kit.colors?.primary?.hex;
  if (!/^#[a-f0-9]{6}$/i.test(accent)) throw Error('Expected a primary hex color in the brand kit');
  const rgb = [1, 3, 5]
    .map((i) => parseInt(accent.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  if (1.05 / (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2] + 0.05) < 4.5)
    throw Error('Primary color needs 4.5:1 contrast against white for links and table headers');
  function font(role: 'body' | 'display', weight: number) {
    const family = kit.typography?.[role]?.family;
    if (typeof family !== 'string' || !/^[\w -]+$/.test(family))
      throw Error('Invalid font family for ' + role);
    return readFileSync(join(root, 'fonts', family + '-' + weight + '.woff'));
  }
  return { accent, display: font('display', 400), body: font('body', 400), bold: font('body', 700) };
}

const escape = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const ink = '#1b2536',
  tint = '#f1f4f8';
const styles = {
  title: [24, 32, 10],
  lead: [13, 17, 13],
  section: [14, 19, 5],
  body: [11, 14.5, 9],
  cell: [10, 13, 0],
} as const;
type Style = keyof typeof styles;

// Layout is measured once. Both outputs use the same page breaks, font files and column ratios.
export async function render(source: string, kitPath?: string) {
  const { pages, key } = parseDocument(source);
  const brand = theme(kitPath);
  const title = pages[0].blocks[0];
  if (title.kind !== 'title') throw Error('Missing title');
  const name = title.runs.map((r) => r.text).join('');
  const doc = new PDFDocument({
    size: 'LETTER',
    margin: 0,
    autoFirstPage: false,
    info: { Title: name },
  });
  const chunks: Buffer[] = [];
  doc.on('data', (part) => chunks.push(part));
  const pdf = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });
  let css = '';
  for (const font of ['display', 'body', 'bold'] as const) {
    doc.registerFont(font, brand[font]);
    css += `@font-face{font-family:Forge${font};src:url(data:font/woff;base64,${brand[font].toString('base64')})}`;
  }
  for (const [kind, [size, line, gap]] of Object.entries(styles)) {
    css += `.${kind}{font-size:${size}pt;line-height:${line}pt;margin:0 0 ${gap}pt}`;
  }
  const { accent } = brand;
  const left = 42,
    width = 528;
  // Wrap runs together, preserving emphasis and link targets across line breaks.
  function layout(runs: Run[], kind: Style, max: number, strong = false, inverse = false) {
    const [size, line] = styles[kind];
    let x = 0,
      y = 0,
      html = '';
    const draw: ((x: number, y: number) => void)[] = [];
    for (const run of runs) {
      const font =
        kind === 'title' ? 'display' : strong || run.bold || kind === 'section' ? 'bold' : 'body';
      const color = inverse ? '#ffffff' : run.href || kind === 'lead' ? accent : ink;
      let content = escape(run.text);
      if (run.bold) content = '<strong>' + content + '</strong>';
      if (run.href) content = `<a href="${escape(run.href)}">${content}</a>`;
      html += content;
      doc.font(font).fontSize(size);
      let segment = '';
      function flush() {
        if (!segment) return;
        const dx = x,
          dy = y,
          text = segment;
        draw.push((a, b) => {
          doc
            .font(font)
            .fontSize(size)
            .fillColor(color)
            .text(text, a + dx, b + dy, {
              lineBreak: false,
              link: run.href,
              underline: !!run.href,
            });
        });
        x += doc.widthOfString(text);
        segment = '';
      }
      for (const word of run.text.match(/\S+|\s+/g) || []) {
        if (doc.widthOfString(word) > max)
          throw Error('Shorten this label or use a named link: ' + word);
        if (word.trim() && x + doc.widthOfString(segment + word) > max) {
          segment = segment.trimEnd();
          flush();
          y += line;
          x = 0;
        }
        if (x || segment || word.trim()) segment += word;
      }
      flush();
    }
    return { html, height: y + line, paint: (x: number, y: number) => draw.forEach((fn) => fn(x, y)) };
  }

  let html = '';
  for (const [index, page] of pages.entries()) {
    doc.addPage();
    const label = key.replaceAll('-', ' ').toUpperCase() + '    /    ' + page.label.toUpperCase();
    const number = index + 1 + ' / ' + pages.length;
    doc.font('bold').fontSize(9).fillColor(accent).text(label, left, 26).text(number, 548, 26);
    doc.moveTo(left, 44).lineTo(570, 44).strokeColor('#c3cbd6').stroke();
    html += `<article><header>${label}<span>${number}</span></header>`;
    let y = 56;
    for (const block of page.blocks) {
      if (block.kind !== 'table') {
        const tag = block.kind === 'title' ? 'h1' : block.kind === 'section' ? 'h2' : 'p';
        const box = layout(block.runs, block.kind, width);
        box.paint(left, y);
        y += box.height + styles[block.kind][2];
        html += `<${tag} class="${block.kind}">${box.html}</${tag}>`;
        continue;
      }
      const count = block.rows[0].length;
      const first = count === 2 ? 0.32 : 0.22;
      const widths = block.rows[0].map((_, i) => (i ? (1 - first) / (count - 1) : first));
      html +=
        '<div><table><colgroup>' +
        widths.map((w) => `<col style="width:${100 * w}%">`).join('') +
        '</colgroup>';
      for (const [i, row] of block.rows.entries()) {
        const cells = row.map((runs, j) => layout(runs, 'cell', width * widths[j] - 16, !i || !j, !i));
        const height = Math.max(...cells.map((c) => c.height)) + 14;
        doc.rect(left, y, width, height).fill(!i ? accent : i % 2 ? tint : '#fafbfc');
        let x = left;
        html += '<tr>';
        cells.forEach((cell, j) => {
          cell.paint(x + 8, y + 6);
          x += width * widths[j];
          const tag = !i || !j ? 'th' : 'td';
          html += `<${tag} class="cell">${cell.html}</${tag}>`;
        });
        html += '</tr>';
        y += height;
      }
      html += '</table></div>';
      y += 13;
    }
    if (y > 757)
      throw Error(
        page.label + ' exceeds the page budget by ' + Math.ceil(y - 757) + 'pt. Shorten the copy.',
      );
    html += '</article>';
  }
  doc.end();
  return {
    pdf: await pdf,
    html: `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(name)}</title>
<style>${css}
body{background:${tint};color:${ink};margin:0;font-family:Forgebody,sans-serif}
article{max-width:528pt;margin:20px auto;padding:26pt min(5vw,42pt);background:white}
header{display:flex;justify-content:space-between;font:9pt Forgebold;color:${accent};border-bottom:1px solid #c3cbd6;padding-bottom:8pt;margin-bottom:12pt}
h1{font:normal 24pt Forgedisplay}h2,strong,th{font-family:Forgebold;font-weight:normal}
a,.lead{color:${accent}}div{overflow:auto}table{width:100%;min-width:460px;border-collapse:collapse;margin-bottom:13pt}
th,td{text-align:left;padding:7pt 8pt;vertical-align:top}tr{background:#fafbfc}tr:nth-child(even){background:${tint}}
tr:first-child,tr:first-child a{background:${accent};color:white}
@media print{article{break-after:page;margin:0;padding:0}article:last-child{break-after:auto}body{background:white}*{print-color-adjust:exact}}
</style>${html}</html>`,
  };
}
