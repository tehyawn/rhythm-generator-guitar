// Tests for playback timing (task 1.5), tempo (1.6) and faders (1.7).
// The sound itself needs a browser; these test the parts that decide when sounds play.
// Run with: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTimeline, clampTempo, faderToGain, secondsPerSlot } from '../js/audio.js';
import { picksToSounds } from '../js/generator.js';

const sounds = picksToSounds([1, 2, 1, 1, 2, 2, 2, 1]); // 1 (2) 3 4 | (1) (2) (3) 4

test('one bar of count-in, then a click on every beat of the exercise', () => {
  const tl = buildTimeline(sounds, 2, { countIn: 1 });
  assert.equal(tl.clicks.length, 12);
  assert.deepEqual(tl.clicks.filter(c => c.countIn).map(c => c.slot), [0, 2, 4, 6]);
});

test('beat 1 of every bar is accented, count-in included', () => {
  const tl = buildTimeline(sounds, 2, { countIn: 1 });
  assert.deepEqual(tl.clicks.filter(c => c.accent).map(c => c.slot), [0, 8, 16]);
});

test('notes start after the count-in, and rests make no sound', () => {
  const tl = buildTimeline(sounds, 2, { countIn: 1 });
  assert.deepEqual(tl.notes.map(n => n.slot - 8), [0, 4, 6, 14]);
});

test('no count-in: notes start at once', () => {
  const tl = buildTimeline(sounds, 2, { countIn: 0 });
  assert.equal(tl.notes[0].slot, 0);
  assert.equal(tl.clicks.length, 8);
});

test('a note rings for its full length (for open strokes)', () => {
  const tied = [{ start: 0, length: 4, kind: 'note' }, { start: 4, length: 4, kind: 'rest' }];
  assert.equal(buildTimeline(tied, 1, { countIn: 0 }).notes[0].length, 4);
});

test('tempo goes in steps of 1 BPM between 40 and 160', () => {
  assert.equal(clampTempo(61), 61);
  assert.equal(clampTempo(60.6), 61);
  assert.equal(clampTempo(20), 40);
  assert.equal(clampTempo(300), 160);
  assert.equal(clampTempo('abc'), 60);
});

test('at 60 BPM a beat lasts one second', () => {
  assert.equal(secondsPerSlot(60) * 2, 1);
  assert.equal(secondsPerSlot(120) * 2, 0.5);
});

test('each fader goes to silence at 0 and full at 100', () => {
  assert.equal(faderToGain(0), 0);
  assert.equal(faderToGain(100), 1);
  assert.ok(faderToGain(50) > 0 && faderToGain(50) < 0.5);
});
