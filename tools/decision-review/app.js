import { auditEditorial } from '../../src/documents/editorial.ts';
import { profiles } from '../../src/documents/profiles.ts';
import practice from '../../examples/decision-review/practice.md';
import brief from '../../examples/decision-review/brief.md';
const el = (id) => document.getElementById(id);
for (const key of Object.keys(profiles)) el('profile').add(new Option(key.replaceAll('-', ' '), key));
let report;
function invalidate() {
  el('report').replaceChildren();
  el('summary').textContent = 'Review the current text to see findings.';
  el('save').disabled = true;
  report = undefined;
}
function review() {
  invalidate();
  try {
    report = auditEditorial(el('draft').value, el('format').value, el('profile').value);
    el('summary').textContent =
      report.verdict === 'pass'
        ? 'Automated checks passed. Verify the evidence.'
        : report.errors + ' errors · ' + report.reviews + ' review prompts';
    for (const f of report.findings) {
      const card = document.createElement('article');
      card.className = f.severity;
      for (const [tag, content] of [
        ['b', f.severity.toUpperCase() + ' · ' + f.rule],
        ['p', f.message],
        ['div', f.location],
      ]) {
        const child = document.createElement(tag);
        child.textContent = content;
        card.append(child);
      }
      el('report').append(card);
    }
    el('save').disabled = false;
  } catch {
    el('summary').textContent = 'Could not review this input. Check the format or shorten the draft.';
  }
}
function load(text) {
  if (
    el('draft').value &&
    ![brief, practice].includes(el('draft').value) &&
    !confirm('Replace your edited draft?')
  )
    return;
  el('draft').value = text;
  el('profile').value = 'vendor-selection';
  el('format').value = 'md';
  if (text) review();
  else invalidate();
}
el('controls').onsubmit = (e) => {
  e.preventDefault();
  review();
};
el('practice').onclick = () => load(practice);
el('brief').onclick = () => load(brief);
el('clear').onclick = () => load('');
for (const id of ['profile', 'format', 'draft']) el(id).oninput = invalidate;
el('save').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
  );
  link.download = 'editorial-review.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
load(practice);
