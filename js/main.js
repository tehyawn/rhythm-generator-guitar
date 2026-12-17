// Rhythm Generator - Phase 1 preview page.
// A generated exercise you can play (tasks 1.5 to 1.7), and the 16 Module 1 patterns
// as a check on the drawing (task 1.4).

import { generate, newSeed, PRESETS } from './generator.js';
import { note, rest, joinRests } from './rhythm.js';
import { writeRhythm, SYMBOL_SETS } from './notation.js';
import { renderExercise } from './render.js';
import { Player, buildTimeline, clampTempo } from './audio.js';

const BUILD = 'Phase 1 - tasks 1.1 to 1.8';

// The 16 one-bar patterns, in the course's order. N = note, R = rest.
const SIXTEEN = ['NNNN', 'RNNN', 'RRNN', 'RRRN', 'NRRR', 'NNRR', 'NNNR', 'NRNN',
                 'NNRN', 'RNNR', 'NRRN', 'RNRR', 'RRNR', 'RNRN', 'NRNR', 'RRRR'];

const symbols = SYMBOL_SETS[PRESETS.quarters.symbols];
const $ = id => document.getElementById(id);
const player = new Player();

let seed = newSeed();
let bars = 2;           // the Module 1 presets start at 2 bars (spec 6)
let exercise = null;

function width(el) {
  return el.clientWidth || window.innerWidth;
}

function showExercise() {
  const box = $('exercise');
  exercise = generate({ preset: 'quarters', bars, seed });
  box.innerHTML = renderExercise(writeRhythm(exercise.sounds, symbols), exercise.bars, { widthPx: width(box) });
  $('exercise-meta').textContent = `Seed ${seed}`;
}

function showPatterns() {
  const list = $('patterns');
  list.innerHTML = '';
  for (const pattern of SIXTEEN) {
    const sounds = joinRests([...pattern].map((c, i) => (c === 'N' ? note(i * 2, 2) : rest(i * 2, 2))));
    const item = document.createElement('li');
    item.innerHTML = renderExercise(writeRhythm(sounds, symbols), 1, { widthPx: width(list) });
    list.appendChild(item);
  }
}

// --- Playback ------------------------------------------------------------------------------

function highlight(beat) {
  for (const el of document.querySelectorAll('#exercise .count.now')) el.classList.remove('now');
  if (beat === null) return;
  const el = document.querySelector(`#exercise .count[data-beat="${beat}"]`);
  if (el) el.classList.add('now');
}

player.onBeat = (beat, isCountIn) => {
  if (isCountIn) {
    // During the count-in, beat runs from -4 to -1: show "1 2 3 4" as it counts.
    $('status').textContent = `Count-in: ${beat + 5}`;
    highlight(null);
  } else {
    $('status').textContent = '';
    highlight(beat % (exercise.bars * 4));
  }
};

player.onStop = () => {
  $('play').textContent = 'Play';
  $('play').setAttribute('aria-pressed', 'false');
  $('status').textContent = '';
  highlight(null);
};

async function start() {
  player.setTempo($('bpm').value);
  try {
    await player.play(buildTimeline(exercise.sounds, exercise.bars, { countIn: 1 }));
  } catch (e) {
    $('status').textContent = 'Sound could not start on this device.';
    return;
  }
  $('play').textContent = 'Stop';
  $('play').setAttribute('aria-pressed', 'true');
}

$('play').addEventListener('click', () => (player.playing ? player.stop() : start()));

// --- Tempo: steps of 1 BPM -----------------------------------------------------------------

function setTempo(value) {
  const bpm = clampTempo(value);
  $('bpm').value = bpm;
  player.setTempo(bpm);
}
$('slower').addEventListener('click', () => setTempo(Number($('bpm').value) - 1));
$('faster').addEventListener('click', () => setTempo(Number($('bpm').value) + 1));
$('bpm').addEventListener('change', () => setTempo($('bpm').value));

// --- Faders --------------------------------------------------------------------------------

$('click').addEventListener('input', e => { player.setClickLevel(e.target.value); $('click-out').textContent = e.target.value; });
$('rhythm').addEventListener('input', e => { player.setRhythmLevel(e.target.value); $('rhythm-out').textContent = e.target.value; });

// --- Strokes -------------------------------------------------------------------------------

for (const r of document.querySelectorAll('input[name="stroke"]')) {
  r.addEventListener('change', () => { player.stroke = r.value; });
}

// --- New exercise and bars ---------------------------------------------------------------

// Show a new exercise; if it was playing, carry on playing the new one from a fresh count-in.
function refresh(newRhythm) {
  const wasPlaying = player.playing;
  player.stop();
  if (newRhythm) seed = newSeed();
  showExercise();
  if (wasPlaying) start();
}

$('new').addEventListener('click', () => refresh(true));

for (const r of document.querySelectorAll('input[name="bars"]')) {
  r.addEventListener('change', () => { bars = Number(r.value); refresh(true); });
}

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (!player.playing) showExercise(); showPatterns(); }, 150);
});

$('build').textContent = BUILD;
showExercise();
showPatterns();
