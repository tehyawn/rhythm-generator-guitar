// Rhythm Generator - the page.
// Everything the student sets is kept in one settings object, which is also written to the
// address, so the page's own link always reopens exactly what is on screen (tasks 1.9, 1.10).

import { generate, PRESETS, newSeed, SIXTEEN, hasPatterns } from './generator.js';
import { note, rest, joinRests } from './rhythm.js';
import { writeRhythm, SYMBOL_SETS } from './notation.js';
import { renderExercise } from './render.js';
import { Player, buildTimeline, clampTempo } from './audio.js';
import { parseSettings, toQuery, presetForStroke } from './settings.js';
import { parseBar, fitChords, carriedChords } from './chords.js';
import { loadFavourites, addFavourite, removeFavourite, isFavourite } from './favourites.js';

const BUILD = 'Phase 2 - Module 2 rhythms, the 16 patterns';

const RHYTHM_NAMES = { quarters: 'Quarter notes and rests', 'quarters-open': 'Quarter notes and rests',
                       'long-values': 'Half and whole notes' };

const $ = id => document.getElementById(id);
const player = new Player();

let s = parseSettings(location.search);   // the settings: from the link, or the defaults
s.chords = fitChords(s.chords, s.bars);
let exercise = null;

const symbols = () => SYMBOL_SETS[PRESETS[s.preset].symbols];
const query = () => toQuery(s);
const link = () => location.origin + location.pathname + query();
const width = el => el.clientWidth || window.innerWidth;

// Keep the address in step with the screen, so it can be shared or saved.
function syncAddress() {
  history.replaceState(null, '', query());
  updateSaveButton();
}

// --- Showing the exercise -------------------------------------------------------------------

function showExercise() {
  exercise = generate({ preset: s.preset, bars: s.bars, seed: s.seed, restBars: s.restBars, pattern: s.pattern });
  const box = $('exercise');
  box.innerHTML = renderExercise(writeRhythm(exercise.sounds, symbols()), exercise.bars,
    { widthPx: width(box), countsOn: s.counts, chords: s.chords });
  $('exercise-meta').textContent = s.pattern ? `Pattern ${s.pattern}` : `Seed ${s.seed}`;
  showPatternRow();
  syncAddress();
}

function showControls() {
  $('bpm').value = s.bpm;
  $('click').value = s.click; $('click-out').textContent = s.click;
  $('rhythm').value = s.rhythm; $('rhythm-out').textContent = s.rhythm;
  for (const r of document.querySelectorAll('input[name="bars"]')) r.checked = Number(r.value) === s.bars;
  for (const r of document.querySelectorAll('input[name="stroke"]')) r.checked = r.value === s.stroke;
  $('rhythms').value = s.preset.startsWith('quarters') ? 'quarters' : s.preset;
  $('counts').checked = s.counts;
  $('countIn').value = String(s.countIn);
  player.setTempo(s.bpm);
  player.setClickLevel(s.click);
  player.setRhythmLevel(s.rhythm);
  player.stroke = s.stroke;
}

// --- Chords (task 1.11) ----------------------------------------------------------------------

function showChordFields() {
  const box = $('chord-fields');
  box.innerHTML = '';
  s.chords.forEach((value, i) => {
    const label = document.createElement('label');
    label.innerHTML = `<span>Bar ${i + 1}</span>`;
    const input = document.createElement('input');
    input.type = 'text';
    input.value = value;
    input.setAttribute('autocapitalize', 'off');
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.addEventListener('input', () => {
      s.chords[i] = input.value;
      checkChords();
      showExercise();
    });
    label.appendChild(input);
    box.appendChild(label);
  });
  checkChords();
}

// Empty bars show the chord carried into them as a grey hint, and unrecognised chords stay
// as typed, with a gentle warning (spec 8).
function checkChords() {
  const inputs = [...$('chord-fields').querySelectorAll('input')];
  const carried = carriedChords(s.chords);
  inputs.forEach((input, i) => {
    input.placeholder = carried[i] || '';
    input.classList.toggle('odd', parseBar(s.chords[i]).unrecognised.length > 0);
  });
  const odd = s.chords.flatMap(c => parseBar(c).unrecognised);
  $('chord-warning').textContent = odd.length
    ? `Not a chord we recognise: ${odd.join(', ')}. It is shown as typed.` : '';
}

// --- Playback (tasks 1.5 to 1.7) --------------------------------------------------------------

function highlight(beat) {
  for (const el of document.querySelectorAll('#exercise .count.now')) el.classList.remove('now');
  if (beat === null) return;
  const el = document.querySelector(`#exercise .count[data-beat="${beat}"]`);
  if (el) el.classList.add('now');
}

player.onBeat = (beat, isCountIn) => {
  if (isCountIn) {
    $('status').textContent = `Count-in: ${((beat % 4) + 4) % 4 + 1}`;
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
  try {
    await player.play(buildTimeline(exercise.sounds, exercise.bars, { countIn: s.countIn }));
  } catch (e) {
    $('status').textContent = 'Sound could not start on this device.';
    return;
  }
  $('play').textContent = 'Stop';
  $('play').setAttribute('aria-pressed', 'true');
}

$('play').addEventListener('click', () => (player.playing ? player.stop() : start()));

// Show a new or changed exercise; if it was playing, carry on from a fresh count-in.
function refresh(newRhythm) {
  const wasPlaying = player.playing;
  player.stop();
  if (newRhythm) s.seed = newSeed();
  showExercise();
  if (wasPlaying) start();
}

$('new').addEventListener('click', () => { s.pattern = 0; refresh(true); });

// --- One of the 16 patterns (Module 1 presets) --------------------------------------------------

function showPatternRow() {
  $('pattern-row').hidden = !hasPatterns(s.preset);
  $('pattern').value = String(s.pattern);
  $('prev-pattern').hidden = $('next-pattern').hidden = !s.pattern;
  $('prev-pattern').disabled = s.pattern <= 1;
  $('next-pattern').disabled = s.pattern >= 16;
}
for (let i = 1; i <= 16; i++) $('pattern').add(new Option(`Pattern ${i}`, String(i)));
function setPattern(n) { s.pattern = Math.max(0, Math.min(16, n)); refresh(false); }
$('pattern').addEventListener('change', e => setPattern(Number(e.target.value)));
$('prev-pattern').addEventListener('click', () => setPattern(s.pattern - 1));
$('next-pattern').addEventListener('click', () => setPattern(s.pattern + 1));

// --- Settings --------------------------------------------------------------------------------

function setTempo(value) {
  s.bpm = clampTempo(value);
  $('bpm').value = s.bpm;
  player.setTempo(s.bpm);
  syncAddress();
}
$('slower').addEventListener('click', () => setTempo(s.bpm - 1));
$('faster').addEventListener('click', () => setTempo(s.bpm + 1));
$('bpm').addEventListener('change', () => setTempo($('bpm').value));

$('click').addEventListener('input', e => {
  s.click = Number(e.target.value); player.setClickLevel(s.click); $('click-out').textContent = s.click;
  syncAddress();
});
$('rhythm').addEventListener('input', e => {
  s.rhythm = Number(e.target.value); player.setRhythmLevel(s.rhythm); $('rhythm-out').textContent = s.rhythm;
  syncAddress();
});

for (const r of document.querySelectorAll('input[name="bars"]')) {
  r.addEventListener('change', () => {
    s.bars = Number(r.value);
    s.chords = fitChords(s.chords, s.bars);
    showChordFields();
    refresh(true);
  });
}

for (const r of document.querySelectorAll('input[name="stroke"]')) {
  r.addEventListener('change', () => {
    s.stroke = r.value;
    s.preset = presetForStroke(s.preset, s.stroke);
    player.stroke = s.stroke;
    syncAddress();
  });
}

// Choosing the rhythms switches preset; the preset sets its own defaults for all-rest bars.
$('rhythms').addEventListener('change', e => {
  s.preset = e.target.value === 'quarters' ? presetForStroke('quarters', s.stroke) : e.target.value;
  s.restBars = PRESETS[s.preset].restBars;
  if (!hasPatterns(s.preset)) s.pattern = 0;
  refresh(true);
});

$('counts').addEventListener('change', e => { s.counts = e.target.checked; refresh(false); });
$('countIn').addEventListener('change', e => { s.countIn = Number(e.target.value); refresh(false); });

// --- Favourites and links (task 1.12) ----------------------------------------------------------

function updateSaveButton() {
  const saved = isFavourite(query());
  $('save').textContent = saved ? 'Saved to favourites' : 'Save to favourites';
  $('save').setAttribute('aria-pressed', String(saved));
}

function showFavourites() {
  const list = loadFavourites();
  $('fav-empty').hidden = list.length > 0;
  const ul = $('favourites');
  ul.innerHTML = '';
  for (const f of list) {
    const settings = parseSettings(f.query);
    const li = document.createElement('li');
    const text = document.createElement('div');
    text.className = 'fav-text';
    text.textContent = settings.pattern ? `Pattern ${settings.pattern}` : (RHYTHM_NAMES[settings.preset] || 'Rhythm');
    const chords = settings.chords.filter(Boolean).join(' | ');
    const meta = document.createElement('span');
    meta.className = 'meta';
    meta.textContent = `${settings.bars} bars · ${settings.bpm} BPM · ${settings.stroke}${chords ? ' · ' + chords : ''}`;
    text.appendChild(meta);
    const open = document.createElement('button');
    open.type = 'button'; open.className = 'button quiet small'; open.textContent = 'Open';
    open.addEventListener('click', () => openSettings(f.query));
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'button quiet small'; del.textContent = 'Remove';
    del.setAttribute('aria-label', `Remove ${text.firstChild.textContent}`);
    del.addEventListener('click', () => { removeFavourite(f.id); showFavourites(); updateSaveButton(); });
    li.append(text, open, del);
    ul.appendChild(li);
  }
}

function openSettings(q) {
  player.stop();
  s = parseSettings(q);
  s.chords = fitChords(s.chords, s.bars);
  showControls();
  showChordFields();
  showExercise();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

$('save').addEventListener('click', () => {
  if (isFavourite(query())) return;
  const saved = addFavourite({ query: query() });
  $('link-note').textContent = saved ? 'Saved on this device.' : 'This browser is not letting the page save. Try Copy link instead.';
  showFavourites();
  updateSaveButton();
});

$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(link());
    $('link-note').textContent = 'Link copied. It opens this exact exercise and settings.';
  } catch (e) {
    $('link-note').textContent = link();
  }
});

// --- The 16-pattern check ----------------------------------------------------------------------

function showPatterns() {
  const list = $('patterns');
  list.innerHTML = '';
  for (const pattern of SIXTEEN) {
    const sounds = joinRests([...pattern].map((c, i) => (c === 'N' ? note(i * 2, 2) : rest(i * 2, 2))));
    const item = document.createElement('li');
    item.innerHTML = renderExercise(writeRhythm(sounds, SYMBOL_SETS.module1), 1, { widthPx: width(list) });
    list.appendChild(item);
  }
}
$('patterns').closest('details').addEventListener('toggle', e => { if (e.target.open) showPatterns(); });

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (!player.playing) showExercise(); }, 150);
});

$('build').textContent = BUILD;
showControls();
showChordFields();
showExercise();
showFavourites();
