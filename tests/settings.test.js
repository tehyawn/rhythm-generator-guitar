// Tests for links (task 1.9), presets (1.10), chords (1.11) and favourites (1.12).
// Run with: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSettings, toQuery, presetForStroke } from '../js/settings.js';
import { isChord, parseBar, parseChordParam, chordsToParam, fitChords, carriedChords } from '../js/chords.js';
import { loadFavourites, addFavourite, removeFavourite, isFavourite } from '../js/favourites.js';
import { renderExercise } from '../js/render.js';
import { writeRhythm, SYMBOL_SETS } from '../js/notation.js';
import { generate } from '../js/generator.js';

// --- Links (1.9) ---

test("the spec's example link opens with the right settings", () => {
  const s = parseSettings('?preset=quarters&bars=4&bpm=60');
  assert.equal(s.preset, 'quarters');
  assert.equal(s.bars, 4);
  assert.equal(s.bpm, 60);
  assert.equal(s.stroke, 'muted');
  assert.equal(s.click, 80);
  assert.equal(s.rhythm, 80);
  assert.equal(s.countIn, 1);
  assert.equal(s.counts, true);
});

test('every setting in the spec can be set from the address', () => {
  const s = parseSettings('?preset=quarters&bars=8&bpm=72&click=50&rhythm=0&stroke=open&restBars=off' +
    '&counts=off&countIn=2&chords=Em|G|D+C&seed=4242');
  assert.deepEqual(
    [s.bars, s.bpm, s.click, s.rhythm, s.stroke, s.restBars, s.counts, s.countIn, s.seed],
    [8, 72, 50, 0, 'open', false, false, 2, 4242]);
  assert.deepEqual(s.chords, ['Em', 'G', 'D C']);
});

test('a link with nothing in it gives the defaults', () => {
  const s = parseSettings('');
  assert.deepEqual([s.preset, s.bars, s.bpm, s.stroke], ['quarters', 2, 60, 'muted']);
  assert.ok(Number.isInteger(s.seed));
});

test('values that are not allowed fall back to the defaults, so a link never breaks the page', () => {
  const s = parseSettings('?preset=nope&bars=3&bpm=abc&click=200&stroke=loud&countIn=5&seed=x');
  assert.deepEqual([s.preset, s.bars, s.bpm, s.click, s.stroke, s.countIn], ['quarters', 2, 60, 80, 'muted', 1]);
  assert.ok(Number.isInteger(s.seed));
});

test('tempo in a link is kept between 40 and 160', () => {
  assert.equal(parseSettings('?bpm=20').bpm, 40);
  assert.equal(parseSettings('?bpm=500').bpm, 160);
});

test('writing settings back gives a link that reopens exactly the same exercise', () => {
  const s = parseSettings('?preset=quarters&bars=4&bpm=66&chords=Em|G&seed=123');
  const again = parseSettings(toQuery(s));
  assert.deepEqual(again, s);
  assert.deepEqual(generate({ ...again }).sounds, generate({ ...s }).sounds);
});

test('links stay short: only what differs from the preset is written', () => {
  const q = toQuery(parseSettings('?preset=quarters&seed=7'));
  assert.equal(q, '?preset=quarters&seed=7');
});

test('chords in a link keep their bar separators readable', () => {
  const q = toQuery(parseSettings('?chords=Em|G|F+Ab&seed=1'));
  assert.ok(q.includes('chords=Em|G|F+Ab'), q);
});

// --- Presets (1.10) ---

test('quarters is muted and quarters-open is open, both allowing all-rest bars', () => {
  const m = parseSettings('?preset=quarters');
  const o = parseSettings('?preset=quarters-open');
  assert.deepEqual([m.stroke, m.restBars], ['muted', true]);
  assert.deepEqual([o.stroke, o.restBars], ['open', true]);
});

test('switching muted or open strokes switches between the two Module 1 presets', () => {
  assert.equal(presetForStroke('quarters', 'open'), 'quarters-open');
  assert.equal(presetForStroke('quarters-open', 'muted'), 'quarters');
});

test('the quarters-open link is short too', () => {
  assert.equal(toQuery(parseSettings('?preset=quarters-open&seed=9')), '?preset=quarters-open&seed=9');
});

// --- Chords (1.11) ---

test('the chord symbols in the spec are all recognised', () => {
  for (const c of ['F', 'Ab', 'Em', 'G7', 'Cmaj7', 'Am7', 'Fm7b5', 'Bdim', 'Eaug', 'Dsus4', 'Cadd9', 'G/B', 'C#m7', 'Bbmaj9'])
    assert.ok(isChord(c), c);
});

test('words that are not chords are flagged but kept as typed', () => {
  const bar = parseBar('Em hello');
  assert.deepEqual(bar.chords, ['Em', 'hello']);
  assert.deepEqual(bar.unrecognised, ['hello']);
});

test('a bar holds at most two chords', () => {
  assert.deepEqual(parseBar('C G Am F').chords, ['C', 'G']);
});

test('chords go to and from the link form', () => {
  assert.deepEqual(parseChordParam('Em|G|F Ab'), ['Em', 'G', 'F Ab']);
  assert.equal(chordsToParam(['Em', '', 'G', '', '']), 'Em||G');
  assert.equal(chordsToParam(['', '']), '');
});

test('changing the number of bars keeps the chords that still fit', () => {
  assert.deepEqual(fitChords(['Em', 'G', 'D', 'C'], 2), ['Em', 'G']);
  assert.deepEqual(fitChords(['Em'], 4), ['Em', '', '', '']);
});

test('a chord carries forward into the empty bars after it', () => {
  assert.deepEqual(carriedChords(['Em', '', 'G', '', 'F Ab', '']), [null, 'Em', null, 'G', null, 'Ab']);
});

test('chords are drawn over their bars, a second chord at beat 3', () => {
  const ex = generate({ preset: 'quarters', bars: 2, seed: 3 });
  const svg = renderExercise(writeRhythm(ex.sounds, SYMBOL_SETS.module1), 2, { chords: ['Em', 'F Ab'] });
  const chords = [...svg.matchAll(/class="chord" x="([\d.]+)"[^>]*>([^<]+)</g)].map(m => [Number(m[1]), m[2]]);
  assert.deepEqual(chords.map(c => c[1]), ['Em', 'F', 'Ab']);
  assert.ok(chords[2][0] > chords[1][0], 'Ab sits after F in the bar');
});

test('typed chords cannot break the drawing', () => {
  const ex = generate({ preset: 'quarters', bars: 2, seed: 3 });
  const svg = renderExercise(writeRhythm(ex.sounds, SYMBOL_SETS.module1), 2, { chords: ['<b>', ''] });
  assert.ok(svg.includes('&lt;b&gt;') && !svg.includes('<b>'));
});

// --- Favourites (1.12) ---

function memoryStore() {
  const data = {};
  return { getItem: k => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); } };
}

test('a favourite saves the link, and reopens the same settings and chords', () => {
  const store = memoryStore();
  const q = toQuery(parseSettings('?preset=quarters-open&bars=4&bpm=70&chords=Em|G&seed=55'));
  addFavourite({ query: q, counts: '1 (2) 3 4' }, store);
  const [f] = loadFavourites(store);
  assert.equal(f.query, q);
  const s = parseSettings(f.query);
  assert.deepEqual([s.preset, s.bars, s.bpm, s.seed, s.chords[0]], ['quarters-open', 4, 70, 55, 'Em']);
  assert.ok(isFavourite(q, store));
});

test('saving the same exercise twice keeps one, and the newest is first', () => {
  const store = memoryStore();
  addFavourite({ query: '?a', counts: 'a' }, store);
  addFavourite({ query: '?b', counts: 'b' }, store);
  addFavourite({ query: '?a', counts: 'a' }, store);
  assert.deepEqual(loadFavourites(store).map(f => f.query), ['?a', '?b']);
});

test('a favourite can be removed', () => {
  const store = memoryStore();
  addFavourite({ query: '?a', counts: 'a' }, store);
  const [f] = loadFavourites(store);
  removeFavourite(f.id, store);
  assert.equal(loadFavourites(store).length, 0);
});

test('a browser that blocks storage does not break the page', () => {
  const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
  assert.deepEqual(loadFavourites(blocked), []);
  assert.equal(addFavourite({ query: '?a', counts: 'a' }, blocked), null);
});
