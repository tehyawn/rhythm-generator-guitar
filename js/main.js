// Rhythm Generator - Phase 0 test page.
// Shows the design system colours and one sample bar, so the set-up can be checked on a phone.

const BUILD = 'Phase 0 - set-up';

// Colours the app will use, read from the design system tokens.
const SWATCHES = [
  ['Paper', '--og-paper'],
  ['Card', '--og-paper-alt'],
  ['Line', '--og-paper-line'],
  ['Ink', '--og-ink-on-paper'],
  ['Body text', '--og-grey-on-paper'],
  ['Labels', '--og-grey-mid'],
  ['Orange', '--og-orange'],
];

function showSwatches() {
  const list = document.getElementById('swatches');
  const styles = getComputedStyle(document.documentElement);
  for (const [name, token] of SWATCHES) {
    const value = styles.getPropertyValue(token).trim();
    const item = document.createElement('li');
    item.innerHTML = `<span class="chip" style="background:var(${token})"></span>${name}<br>${value || 'missing'}`;
    list.appendChild(item);
  }
}

// One bar of 4/4 in slash notation: 'N' is a note, 'R' is a rest.
// A placeholder only: the real notation code is written in Phase 1.
function drawSampleBar(pattern) {
  const W = 600, MID = 70, SP = 10;
  const ink = 'var(--og-ink-on-paper)';
  let svg = `<svg viewBox="0 0 ${W} 170" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sample bar: ${pattern}">`;
  for (let i = 0; i < 5; i++) {
    const y = MID + (i - 2) * SP;
    svg += `<line x1="10" y1="${y}" x2="${W - 10}" y2="${y}" stroke="var(--og-paper-line)" stroke-width="1.5"/>`;
  }
  svg += `<line x1="10" y1="${MID - 2 * SP}" x2="10" y2="${MID + 2 * SP}" stroke="${ink}" stroke-width="2"/>`;
  svg += `<line x1="${W - 10}" y1="${MID - 2 * SP}" x2="${W - 10}" y2="${MID + 2 * SP}" stroke="${ink}" stroke-width="2"/>`;
  const step = (W - 20) / 4;
  [...pattern].forEach((c, i) => {
    const x = 10 + step * (i + 0.5);
    if (c === 'N') {
      svg += `<polygon points="${x - 11},${MID + 10} ${x + 1},${MID + 10} ${x + 11},${MID - 10} ${x - 1},${MID - 10}" fill="${ink}"/>`;
      svg += `<line x1="${x + 10}" y1="${MID - 9}" x2="${x + 10}" y2="${MID - 50}" stroke="${ink}" stroke-width="2.5"/>`;
    } else {
      svg += `<path d="M -4 -20 L 6 -8 C 1 -3 0 1 5 7 L 7 10 C 0 7 -6 9 -3 16 C -2 18 0 20 1 21 C -7 18 -10 11 -3 8 C -1 7 1 7 2 8 L -6 -2 C -1 -7 0 -11 -4 -20 Z" transform="translate(${x},${MID})" fill="${ink}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`;
    }
    const label = c === 'N' ? `${i + 1}` : `(${i + 1})`;
    svg += `<text x="${x}" y="${MID + 62}" text-anchor="middle" font-family="Roboto, sans-serif" font-size="24" font-weight="${c === 'N' ? 700 : 400}" fill="${ink}">${label}</text>`;
  });
  svg += '</svg>';
  document.getElementById('sample-bar').innerHTML = svg;
}

document.getElementById('build').textContent = BUILD;
showSwatches();
drawSampleBar('NRNR');
