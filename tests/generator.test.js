// Tests for the rhythm model (task 1.1) and the generator (task 1.2).
// Run with: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkRhythm, toCounts } from '../js/rhythm.js';
import { generate, picksToSounds, PRESETS } from '../js/generator.js';
import { writeRhythm, SYMBOL_SETS } from '../js/notation.js';

test('the same seed always gives the same exercise', () => {
  const a = generate({ preset: 'quarters', bars: 4, seed: 12345 });
  const b = generate({ preset: 'quarters', bars: 4, seed: 12345 });
  assert.deepEqual(a.sounds, b.sounds);
});

test('different seeds give different exercises', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 50; seed++) {
    seen.add(JSON.stringify(generate({ preset: 'quarters', bars: 4, seed }).sounds));
  }
  assert.ok(seen.size > 40, `only ${seen.size} different exercises from 50 seeds`);
});

for (const bars of [2, 4, 8]) {
  test(`a ${bars}-bar exercise fills exactly ${bars} bars with no gaps`, () => {
    for (let seed = 1; seed <= 100; seed++) {
      checkRhythm(generate({ preset: 'quarters', bars, seed }).sounds, bars);
    }
  });
}

test('the Module 1 presets only use quarter notes and quarter rests', () => {
  for (const preset of ['quarters', 'quarters-open']) {
    assert.deepEqual(PRESETS[preset].options, [1, 2]);
    for (let seed = 1; seed <= 200; seed++) {
      const ex = generate({ preset, bars: 8, seed });
      const pieces = writeRhythm(ex.sounds, SYMBOL_SETS[PRESETS[preset].symbols]);
      assert.ok(pieces.every(p => p.symbol === 'quarter'), `seed ${seed}: ${toCounts(ex.sounds, 8)}`);
    }
  }
});

test('an exercise can start with a rest, or a whole bar of rests', () => {
  const firsts = new Set(), firstBars = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const ex = generate({ preset: 'quarters', bars: 2, seed });
    firsts.add(ex.sounds[0].kind);
    firstBars.add(ex.picks.slice(0, 4).join(''));
  }
  assert.ok(firsts.has('rest'));
  assert.ok(firstBars.has('2222'), 'pattern 16 turns up as the first bar');
  const long = new Set();
  for (let seed = 1; seed <= 300; seed++) long.add(generate({ preset: 'long-values', bars: 2, seed }).sounds[0].kind);
  assert.ok(long.has('rest'));
});

test('no exceptions: an exercise can be all notes or all rests', () => {
  const kinds = new Set();
  for (let seed = 1; seed <= 3000; seed++) {
    const { picks } = generate({ preset: 'quarters', bars: 2, seed });
    if (picks.every(o => o === picks[0])) kinds.add(picks[0]);
  }
  assert.deepEqual([...kinds].sort(), [1, 2]);
});

test('all 16 bars are equally likely in Module 1', () => {
  const n = {};
  for (let seed = 1; seed <= 4000; seed++) {
    const { picks } = generate({ preset: 'quarters', bars: 2, seed });
    const bar = picks.slice(0, 4).join('');
    n[bar] = (n[bar] || 0) + 1;
  }
  assert.equal(Object.keys(n).length, 16);
  for (const c of Object.values(n)) assert.ok(c > 180 && c < 320, `count ${c}`);
});

test('the Module 1 presets allow all-rest bars', () => {
  let found = false;
  for (let seed = 1; seed <= 2000 && !found; seed++) {
    const { picks } = generate({ preset: 'quarters', bars: 8, seed });
    for (let b = 0; b < 8; b++) {
      if (picks.slice(b * 4, b * 4 + 4).every(o => o === 2)) found = true;
    }
  }
  assert.ok(found, 'no all-rest bar in 2000 exercises');
});

test('restBars off: no bar is made entirely of rests', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const { picks } = generate({ preset: 'quarters', bars: 8, seed, restBars: false });
    for (let b = 0; b < 8; b++) {
      assert.ok(!picks.slice(b * 4, b * 4 + 4).every(o => o === 2), `seed ${seed}, bar ${b + 1}`);
    }
  }
});

test('counts are written the way the course writes them', () => {
  const sounds = picksToSounds([1, 2, 1, 2, 2, 2, 2, 1]);
  assert.equal(toCounts(sounds, 2), '1 (2) 3 (4) | (1) (2) (3) 4');
});

test('unknown presets and bar counts are refused', () => {
  assert.throws(() => generate({ preset: 'nope' }));
  assert.throws(() => generate({ bars: 3 }));
});
