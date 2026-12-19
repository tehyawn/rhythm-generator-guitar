// Task 1.9 - Every setting can be set from the address (spec section 6).
// Task 1.10 - The presets quarters and quarters-open set the defaults.
//
// A course page links to the generator with its practice settings, for example
//   ?preset=quarters&bars=4&bpm=60
// The preset sets the defaults, and any other parameter overrides them.
// Anything missing or not valid falls back to the default, so a link never breaks the page.
//
// These parameter names are permanent once Module 1 is published: rename nothing after that.

import { PRESETS, newSeed, hasPatterns } from './generator.js';
import { clampTempo, TEMPO_MIN, TEMPO_MAX } from './audio.js';
import { parseChordParam, chordsToParam } from './chords.js';

export const DEFAULTS = {
  preset: 'quarters',
  bars: 2,
  bpm: 60,
  click: 80,
  rhythm: 80,
  tieRate: 25,
  counts: true,
  countIn: 1,
};

// The settings that come from the preset unless the link sets them.
function presetDefaults(preset) {
  const p = PRESETS[preset];
  return {
    stroke: p.stroke,
    restBars: p.restBars,
    strums: false, // on for the eighth-note presets (Phase 3)
  };
}

const onOff = v => (v === 'on' ? true : v === 'off' ? false : undefined);
const oneOf = (v, list) => (list.includes(v) ? v : undefined);
function intIn(v, min, max) {
  if (v === null || v === '' || !/^-?\d+$/.test(v)) return undefined;
  const n = Number(v);
  return n >= min && n <= max ? n : undefined;
}

// Read settings from an address query, such as location.search.
export function parseSettings(query = '') {
  const q = new URLSearchParams(query);
  const preset = PRESETS[q.get('preset')] ? q.get('preset') : DEFAULTS.preset;
  const base = { ...DEFAULTS, preset, ...presetDefaults(preset) };
  const pick = (value, fallback) => (value === undefined ? fallback : value);

  const bars = Number(oneOf(q.get('bars'), ['2', '4', '8']));
  const bpm = q.get('bpm') !== null && q.get('bpm') !== '' && Number.isFinite(Number(q.get('bpm')))
    ? clampTempo(q.get('bpm')) : undefined;
  return {
    preset,
    bars: bars || base.bars,
    bpm: pick(bpm, base.bpm),
    click: pick(intIn(q.get('click'), 0, 100), base.click),
    rhythm: pick(intIn(q.get('rhythm'), 0, 100), base.rhythm),
    stroke: pick(oneOf(q.get('stroke'), ['muted', 'open']), base.stroke),
    ties: pick(oneOf(q.get('ties'), ['off', 'bar', 'across']), 'off'),
    tieRate: pick(intIn(q.get('tieRate'), 0, 100), base.tieRate),
    restBars: pick(onOff(q.get('restBars')), base.restBars),
    pattern: hasPatterns(preset) ? pick(intIn(q.get('pattern'), 1, 16), 0) : 0,
    counts: pick(onOff(q.get('counts')), base.counts),
    strums: pick(onOff(q.get('strums')), base.strums),
    countIn: pick(intIn(q.get('countIn'), 0, 2), base.countIn),
    chords: parseChordParam(q.get('chords') || ''),
    seed: pick(intIn(q.get('seed'), 0, 2 ** 31), undefined) ?? newSeed(),
  };
}

// Write settings back as an address query. Only what differs from the preset's defaults is
// written, so links stay short; the preset and seed are always written, so the link
// reopens exactly this exercise.
export function toQuery(s) {
  const base = { ...DEFAULTS, ...presetDefaults(s.preset) };
  const q = new URLSearchParams();
  q.set('preset', s.preset);
  if (s.bars !== base.bars) q.set('bars', s.bars);
  if (s.bpm !== base.bpm) q.set('bpm', s.bpm);
  if (s.click !== base.click) q.set('click', s.click);
  if (s.rhythm !== base.rhythm) q.set('rhythm', s.rhythm);
  if (s.stroke !== base.stroke) q.set('stroke', s.stroke);
  if (s.restBars !== base.restBars) q.set('restBars', s.restBars ? 'on' : 'off');
  if (s.counts !== base.counts) q.set('counts', s.counts ? 'on' : 'off');
  if (s.countIn !== base.countIn) q.set('countIn', s.countIn);
  const chords = chordsToParam(s.chords);
  if (chords) q.set('chords', chords);
  // A pattern link needs no seed: the pattern is the exercise.
  if (s.pattern) q.set('pattern', s.pattern);
  else q.set('seed', s.seed);
  return '?' + q.toString().replace(/%7C/g, '|');
}

// The preset that matches muted or open strokes, so links keep using preset names.
export function presetForStroke(preset, stroke) {
  if (preset === 'quarters' || preset === 'quarters-open') return stroke === 'open' ? 'quarters-open' : 'quarters';
  return preset;
}

export { TEMPO_MIN, TEMPO_MAX };
