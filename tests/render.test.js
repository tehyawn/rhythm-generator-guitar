// Tests for drawing in slash notation (task 1.4).
// Run with: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { note, rest, joinRests } from '../js/rhythm.js';
import { writeRhythm, SYMBOL_SETS } from '../js/notation.js';
import { renderExercise, beatCounts, barsPerLine } from '../js/render.js';
import { generate } from '../js/generator.js';

const SIXTEEN = ['NNNN', 'RNNN', 'RRNN', 'RRRN', 'NRRR', 'NNRR', 'NNNR', 'NRNN',
                 'NNRN', 'RNNR', 'NRRN', 'RNRR', 'RRNR', 'RNRN', 'NRNR', 'RRRR'];
const pieces = pattern => writeRhythm(
  joinRests([...pattern].map((c, i) => (c === 'N' ? note(i * 2, 2) : rest(i * 2, 2)))),
  SYMBOL_SETS.module1);
const countsOf = pattern => beatCounts(pieces(pattern), 1).map(c => c.text).join(' ');

for (const pattern of SIXTEEN) {
  test(`pattern ${SIXTEEN.indexOf(pattern) + 1} (${pattern}) draws four symbols and the right counts`, () => {
    const svg = renderExercise(pieces(pattern), 1);
    const notes = (svg.match(/<polygon /g) || []).length;
    const rests = (svg.match(/<path /g) || []).length;
    assert.equal(notes, [...pattern].filter(c => c === 'N').length, 'notes');
    assert.equal(rests, [...pattern].filter(c => c === 'R').length, 'rests');
    const expected = [...pattern].map((c, i) => (c === 'N' ? `${i + 1}` : `(${i + 1})`)).join(' ');
    assert.equal(countsOf(pattern), expected);
  });
}

test('the all-rest bar is counted on every beat', () => {
  assert.equal(countsOf('RRRR'), '(1) (2) (3) (4)');
});

test('a phone shows 2 bars per line, a wide screen 4', () => {
  assert.equal(barsPerLine(375), 2);
  assert.equal(barsPerLine(1200), 4);
});

for (const [bars, widthPx, lines] of [[2, 375, 1], [4, 375, 2], [8, 375, 4], [8, 1200, 2]]) {
  test(`${bars} bars at ${widthPx}px wrap onto ${lines} line(s)`, () => {
    const ex = generate({ preset: 'quarters', bars, seed: 99 });
    const svg = renderExercise(writeRhythm(ex.sounds, SYMBOL_SETS.module1), bars, { widthPx });
    assert.equal((svg.match(/<svg /g) || []).length, lines);
  });
}

test('every line has the same drawing width, so bars line up from line to line', () => {
  const ex = generate({ preset: 'quarters', bars: 8, seed: 5 });
  const svg = renderExercise(writeRhythm(ex.sounds, SYMBOL_SETS.module1), 8, { widthPx: 375 });
  const boxes = new Set(svg.match(/viewBox="[^"]+"/g));
  assert.equal(boxes.size, 1);
});

test('counts can be switched off', () => {
  const svg = renderExercise(pieces('NRNR'), 1, { countsOn: false });
  assert.ok(!svg.includes('class="count"'));
  assert.ok(renderExercise(pieces('NRNR'), 1).includes('class="count"'));
});

test('symbols from later phases are refused rather than drawn wrongly', () => {
  const eighths = writeRhythm([note(0, 1), note(1, 1), note(2, 6)], SYMBOL_SETS.module3);
  assert.throws(() => renderExercise(eighths, 1), /not built yet/);
});
