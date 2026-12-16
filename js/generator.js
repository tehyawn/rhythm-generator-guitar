// Task 1.2 - The generator (spec sections 3 and 5).
//
// Builds an exercise from beat options, picked with a seeded random number generator,
// so the same seed always gives the same exercise (used by links and favourites).

import { note, rest, joinRests, BEATS_PER_BAR, SLOTS_PER_BEAT } from './rhythm.js';

// The five beat options (spec 3). Each is what happens within one beat, in eighth notes.
export const BEAT_OPTIONS = {
  1: [['note', 2]],               // quarter note           1
  2: [['rest', 2]],               // quarter rest           (1)
  3: [['note', 1], ['note', 1]],  // two eighth notes       1 +
  4: [['rest', 1], ['note', 1]],  // eighth rest, eighth    (1) +
  5: [['note', 1], ['rest', 1]],  // eighth, eighth rest    1 (+)
};

// Presets, as far as Phase 1 needs them. Later phases add the rest of spec section 5.
export const PRESETS = {
  quarters:        { options: [1, 2], stroke: 'muted', restBars: true, symbols: 'module1' },
  'quarters-open': { options: [1, 2], stroke: 'open',  restBars: true, symbols: 'module1' },
};

// A small, well-known seeded random number generator (mulberry32).
// Returns a function that gives numbers from 0 (inclusive) to 1 (exclusive).
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newSeed() {
  return Math.floor(Math.random() * 2 ** 31);
}

// Picks one beat option per beat, then checks the guard rails (spec 5).
// If a guard rail fails, it picks again from the same random sequence, so a seed still
// always gives the same exercise.
export function generate({ preset = 'quarters', bars = 2, seed = newSeed(), restBars } = {}) {
  const p = PRESETS[preset];
  if (!p) throw new Error(`Unknown preset: ${preset}`);
  if (![2, 4, 8].includes(bars)) throw new Error(`Bars must be 2, 4 or 8, not ${bars}`);
  const allowRestBars = restBars ?? p.restBars;
  const random = seededRandom(seed);

  for (let attempt = 0; attempt < 1000; attempt++) {
    const picks = [];
    for (let b = 0; b < bars * BEATS_PER_BAR; b++) {
      picks.push(p.options[Math.floor(random() * p.options.length)]);
    }
    if (passesGuardRails(picks, bars, allowRestBars)) {
      return { preset, bars, seed, picks, sounds: picksToSounds(picks) };
    }
  }
  throw new Error('Could not build an exercise that passes the guard rails');
}

// Turn beat options into sounds, joining rests that follow each other.
export function picksToSounds(picks) {
  const sounds = [];
  let pos = 0;
  for (const option of picks) {
    for (const [kind, length] of BEAT_OPTIONS[option]) {
      sounds.push(kind === 'note' ? note(pos, length) : rest(pos, length));
      pos += length;
    }
  }
  return joinRests(sounds);
}

function passesGuardRails(picks, bars, allowRestBars) {
  // The first sound of an exercise is a note.
  if (BEAT_OPTIONS[picks[0]][0][0] !== 'note') return false;
  // No exercise made entirely of one option.
  if (picks.every(o => o === picks[0])) return false;
  // No bar made entirely of rests, unless the preset allows it.
  if (!allowRestBars) {
    for (let b = 0; b < bars; b++) {
      const bar = picks.slice(b * BEATS_PER_BAR, (b + 1) * BEATS_PER_BAR);
      if (bar.every(o => o === 2)) return false;
    }
  }
  return true;
}

export { SLOTS_PER_BEAT };
