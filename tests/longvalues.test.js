// Tests for Phase 2: half and whole notes and rests (Module 2, preset long-values).
// Run with: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../js/generator.js';
import { checkRhythm, toCounts, note, rest, joinRests } from '../js/rhythm.js';
import { writeRhythm, describe, SYMBOL_SETS } from '../js/notation.js';
import { renderExercise, beatCounts } from '../js/render.js';
import { parseSettings, toQuery } from '../js/settings.js';

const written = ex => writeRhythm(ex.sounds, SYMBOL_SETS.module2);

test('Module 1 exercises are unchanged by Phase 2 (saved seeds still give the same rhythm)', () => {
  const ex = generate({ preset: 'quarters', bars: 4, seed: 7 });
  assert.equal(toCounts(ex.sounds, 4), '1 2 (3) (4) | (1) 2 3 4 | (1) (2) 3 4 | (1) (2) 3 4');
});

test('long-values: the same seed always gives the same exercise', () => {
  assert.deepEqual(generate({ preset: 'long-values', bars: 4, seed: 9 }).sounds,
                   generate({ preset: 'long-values', bars: 4, seed: 9 }).sounds);
});

test('long-values: halves start only on beats 1 and 3, wholes fill the bar, and nothing is tied', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const ex = generate({ preset: 'long-values', bars: 8, seed });
    checkRhythm(ex.sounds, 8);
    for (const p of written(ex)) {
      const inBar = p.start % 8;
      assert.ok(['whole', 'half', 'quarter'].includes(p.symbol), `seed ${seed}: ${p.symbol}`);
      if (p.symbol === 'half') assert.ok(inBar === 0 || inBar === 4, `seed ${seed}: half at slot ${inBar}`);
      if (p.symbol === 'whole') assert.equal(inBar, 0);
      assert.equal(p.tie, false, `seed ${seed}: tie`);
    }
  }
});

test('long-values: every value appears across many exercises', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 400; seed++) {
    for (const p of written(generate({ preset: 'long-values', bars: 8, seed, restBars: true }))) seen.add(`${p.symbol} ${p.kind}`);
  }
  for (const v of ['whole note', 'whole rest', 'half note', 'half rest', 'quarter note', 'quarter rest']) assert.ok(seen.has(v), v);
});

test('long-values: the restBars=off override still works', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const ex = generate({ preset: 'long-values', bars: 8, seed, restBars: false });
    for (let b = 0; b < 8; b++) {
      const inBar = ex.sounds.filter(s => s.kind === 'note' && s.start >= b * 8 && s.start < b * 8 + 8);
      assert.ok(inBar.length > 0, `seed ${seed}, bar ${b + 1} is all rests`);
    }
  }
});

test('quarter rests on beats 1 and 2 are written as a half rest in Module 2', () => {
  const sounds = joinRests([rest(0, 2), rest(2, 2), note(4, 4)]);
  assert.equal(describe(writeRhythm(sounds, SYMBOL_SETS.module2)), 'h H');
});

test('half and whole notes are drawn hollow, the half note with a stem', () => {
  const svg = renderExercise(writeRhythm([note(0, 4), note(4, 4), note(8, 8)], SYMBOL_SETS.module2), 2);
  assert.equal((svg.match(/class="hollow"/g) || []).length, 3);
  assert.equal((svg.match(/<line [^>]*y2="-?\d+(\.\d+)?" stroke="var\(--og-ink-on-paper, #171717\)" stroke-width="2.5"/g) || []).length, 2);
});

test('half and whole rests are drawn', () => {
  const svg = renderExercise(writeRhythm(joinRests([rest(0, 4), note(4, 4), rest(8, 8)]), SYMBOL_SETS.module2), 2);
  assert.equal((svg.match(/class="half-rest"/g) || []).length, 1);
  assert.equal((svg.match(/class="whole-rest"/g) || []).length, 1);
});

test('beats a note rings through are counted in a lighter style', () => {
  const counts = beatCounts(writeRhythm([note(0, 4), rest(4, 2), note(6, 2)], SYMBOL_SETS.module2), 1);
  assert.deepEqual(counts.map(c => c.text), ['1', '2', '3', '4']);
  assert.deepEqual(counts.map(c => !!c.held), [false, true, false, false]);
});

test('the long-values link opens with open strokes, and stays short', () => {
  const s = parseSettings('?preset=long-values&seed=3');
  assert.deepEqual([s.stroke, s.restBars], ['open', true]);
  assert.equal(toQuery(s), '?preset=long-values&seed=3');
});

test('all 26 Module 2 bars are equally likely, and silence is written as a whole rest', () => {
  const n = {};
  for (let seed = 1; seed <= 5200; seed++) {
    const bar = generate({ preset: 'long-values', bars: 2, seed }).picks[0].join('');
    n[bar] = (n[bar] || 0) + 1;
  }
  assert.equal(Object.keys(n).length, 26);
  for (const c of Object.values(n)) assert.ok(c > 130 && c < 280, `count ${c}`);
  const silent = writeRhythm(joinRests([rest(0, 4), rest(4, 4), note(8, 8)]), SYMBOL_SETS.module2);
  assert.equal(describe(silent), 'w W');
});
