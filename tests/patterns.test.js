// The 16 patterns as fixed exercises, all-rest bars everywhere, and counts without brackets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, PRESETS, SIXTEEN } from '../js/generator.js';
import { parseSettings, toQuery } from '../js/settings.js';
import { writeRhythm, SYMBOL_SETS } from '../js/notation.js';
import { beatCounts, renderExercise } from '../js/render.js';
import { toCounts } from '../js/rhythm.js';

test('pattern 1 is four quarter notes in every bar', () => {
  const ex = generate({ preset: 'quarters', bars: 2, pattern: 1 });
  assert.equal(toCounts(ex.sounds, 2), '1 2 3 4 | 1 2 3 4');
});

test('every pattern repeats exactly, including the all-rest bar', () => {
  SIXTEEN.forEach((p, i) => {
    const ex = generate({ preset: 'quarters', bars: 4, pattern: i + 1 });
    const one = [...p].map((c, b) => (c === 'N' ? `${b + 1}` : `(${b + 1})`)).join(' ');
    assert.equal(toCounts(ex.sounds, 4), Array(4).fill(one).join(' | '));
  });
});

test('a pattern link is short and reopens the pattern', () => {
  const s = parseSettings('?preset=quarters&pattern=1');
  assert.equal(s.pattern, 1);
  assert.equal(toQuery(s), '?preset=quarters&pattern=1');
  assert.equal(parseSettings('?preset=quarters-open&pattern=7').pattern, 7);
});

test('a pattern is ignored where it does not belong', () => {
  assert.equal(parseSettings('?preset=long-values&pattern=1').pattern, 0);
  assert.equal(parseSettings('?preset=quarters&pattern=17').pattern, 0);
  assert.equal(parseSettings('?preset=quarters&pattern=x').pattern, 0);
});

test('every preset allows all-rest bars', () => {
  for (const p of Object.values(PRESETS)) assert.equal(p.restBars, true);
  let found = false;
  for (let seed = 1; seed < 300 && !found; seed++) {
    const ex = generate({ preset: 'long-values', bars: 8, seed });
    found = ex.picks.some(bar => bar.length === 1 && bar[0] === 'w');
  }
  assert.ok(found, 'a whole-rest bar turns up in long-values');
});

test('counts have no brackets on screen', () => {
  const pieces = writeRhythm(generate({ preset: 'quarters', bars: 2, pattern: 15 }).sounds, SYMBOL_SETS.module1);
  assert.ok(beatCounts(pieces, 2).every(c => !c.text.includes('(')));
  assert.ok(!/>\(\d\)</.test(renderExercise(pieces, 2)));
});
