// Tests for the notation rule (task 1.3), checked against the generator spec.
// Run with: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { note, rest, joinRests, checkRhythm } from '../js/rhythm.js';
import { writeRhythm, describe, SYMBOL_SETS } from '../js/notation.js';

const BEAT = { 1: 0, 2: 2, 3: 4, 4: 6 };   // slot where each beat starts
const write = (sounds, set) => describe(writeRhythm(sounds, SYMBOL_SETS[set]));

// Spec 4.2: "This one rule gives every case in the course".
// Columns: description, start slot, length in eighths, written before dotted notes, written after Module 5.
const SPEC_TABLE = [
  ['Half from beat 2',                 BEAT[2], 4, 'Q~Q',   'Q~Q'],
  ['Half from beat 4',                 BEAT[4], 4, 'Q~Q',   'Q~Q'],
  ['Whole from beat 2',                BEAT[2], 8, 'Q~H~Q', 'Q~H~Q'],
  ['Whole from beat 3',                BEAT[3], 8, 'H~H',   'H~H'],
  ['Whole from beat 4',                BEAT[4], 8, 'Q~H~Q', 'Q~dH'],
  ['3 beats from beat 1',              BEAT[1], 6, 'H~Q',   'dH'],
  ['3 eighths from beat 1',            BEAT[1], 3, 'Q~E',   'dQ'],
  ['3 eighths from beat 2',            BEAT[2], 3, 'Q~E',   'Q~E'],
  ['Quarter-length sound from + of 1', 1,       2, 'E~E',   'E~E'],
];

for (const [name, start, length, before, after] of SPEC_TABLE) {
  test(`spec 4.2: ${name}`, () => {
    assert.equal(write([note(start, length)], 'module3'), before, 'before dotted notes');
    assert.equal(write([note(start, length)], 'module5'), after, 'after Module 5');
  });
}

// The 16 one-bar patterns of Module 1, in the course's order. N = note, R = rest.
const SIXTEEN = ['NNNN', 'RNNN', 'RRNN', 'RRRN', 'NRRR', 'NNRR', 'NNNR', 'NRNN',
                 'NNRN', 'RNNR', 'NRRN', 'RNRR', 'RRNR', 'RNRN', 'NRNR', 'RRRR'];

const barOf = pattern => joinRests([...pattern].map((c, i) => c === 'N' ? note(i * 2, 2) : rest(i * 2, 2)));

// Module 1 (spec 4.5): every rest is a quarter rest, every note a quarter note.
const MODULE1 = {
  NNNN: 'Q Q Q Q', RNNN: 'q Q Q Q', RRNN: 'q q Q Q', RRRN: 'q q q Q',
  NRRR: 'Q q q q', NNRR: 'Q Q q q', NNNR: 'Q Q Q q', NRNN: 'Q q Q Q',
  NNRN: 'Q Q q Q', RNNR: 'q Q Q q', NRRN: 'Q q q Q', RNRR: 'q Q q q',
  RRNR: 'q q Q q', RNRN: 'q Q q Q', NRNR: 'Q q Q q', RRRR: 'q q q q',
};

// Module 2 onwards: the same rhythms with half and whole rests where convention allows.
// Rests on beats 2-3 stay two quarter rests, because a half rest there would hide the midpoint.
const MODULE2 = {
  NNNN: 'Q Q Q Q', RNNN: 'q Q Q Q', RRNN: 'h Q Q',   RRRN: 'h q Q',
  NRRR: 'Q q h',   NNRR: 'Q Q h',   NNNR: 'Q Q Q q', NRNN: 'Q q Q Q',
  NNRN: 'Q Q q Q', RNNR: 'q Q Q q', NRRN: 'Q q q Q', RNRR: 'q Q h',
  RRNR: 'h Q q',   RNRN: 'q Q q Q', NRNR: 'Q q Q q', RRRR: 'w',
};

test('there are exactly 16 different one-bar patterns', () => {
  assert.equal(new Set(SIXTEEN).size, 16);
});

for (const pattern of SIXTEEN) {
  test(`Module 1 pattern ${SIXTEEN.indexOf(pattern) + 1} (${pattern}) uses quarter rests only`, () => {
    const sounds = barOf(pattern);
    checkRhythm(sounds, 1);
    assert.equal(write(sounds, 'module1'), MODULE1[pattern]);
  });
  test(`Module 2 writes pattern ${SIXTEEN.indexOf(pattern) + 1} (${pattern}) with half and whole rests`, () => {
    assert.equal(write(barOf(pattern), 'module2'), MODULE2[pattern]);
  });
}

test('rests are never tied', () => {
  const pieces = writeRhythm([rest(2, 4)], SYMBOL_SETS.module2);
  assert.ok(pieces.every(p => !p.tie));
});

test('an eighth rest then a quarter rest join into one silence, written at the beat', () => {
  // (+ of 1) and (2): an eighth rest, then a quarter rest on beat 2.
  const sounds = joinRests([note(0, 1), rest(1, 1), rest(2, 2), note(4, 4)]);
  assert.equal(write(sounds, 'module3'), 'E e q H');
});

test('a note never crosses a bar line without a tie', () => {
  assert.equal(write([note(6, 4)], 'module2'), 'Q~Q');
});
