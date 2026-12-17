// Rhythm Generator - Phase 1 preview page.
// Shows a generated exercise and the 16 Module 1 patterns, drawn in slash notation,
// so the drawing (task 1.4) can be checked on a phone.

import { generate, newSeed, PRESETS } from './generator.js';
import { note, rest, joinRests } from './rhythm.js';
import { writeRhythm, SYMBOL_SETS } from './notation.js';
import { renderExercise } from './render.js';

const BUILD = 'Phase 1 - tasks 1.1 to 1.4';

// The 16 one-bar patterns, in the course's order. N = note, R = rest.
const SIXTEEN = ['NNNN', 'RNNN', 'RRNN', 'RRRN', 'NRRR', 'NNRR', 'NNNR', 'NRNN',
                 'NNRN', 'RNNR', 'NRRN', 'RNRR', 'RRNR', 'RNRN', 'NRNR', 'RRRR'];

const symbols = SYMBOL_SETS[PRESETS.quarters.symbols];
let seed = newSeed();

function width(el) {
  return el.clientWidth || window.innerWidth;
}

function showExercise() {
  const box = document.getElementById('exercise');
  const ex = generate({ preset: 'quarters', bars: 4, seed });
  box.innerHTML = renderExercise(writeRhythm(ex.sounds, symbols), ex.bars, { widthPx: width(box) });
  document.getElementById('exercise-meta').textContent = `Seed ${seed}`;
}

function showPatterns() {
  const list = document.getElementById('patterns');
  list.innerHTML = '';
  for (const pattern of SIXTEEN) {
    const sounds = joinRests([...pattern].map((c, i) => (c === 'N' ? note(i * 2, 2) : rest(i * 2, 2))));
    const item = document.createElement('li');
    // One bar drawn at the width of a phone's single bar, so each pattern reads at full size.
    item.innerHTML = renderExercise(writeRhythm(sounds, symbols), 1, { widthPx: width(list) });
    list.appendChild(item);
  }
}

document.getElementById('another').addEventListener('click', () => {
  seed = newSeed();
  showExercise();
});

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { showExercise(); showPatterns(); }, 150);
});

document.getElementById('build').textContent = BUILD;
showExercise();
showPatterns();
