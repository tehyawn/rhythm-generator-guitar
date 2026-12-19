// Task 1.4 - Drawing rhythms in slash notation (spec section 9).
//
// Takes the written symbols from notation.js and draws them as SVG:
// slashes with stems on the middle line of a five-line staff, rests in their standard shapes,
// and the counts underneath ("1", "(2)" for a rest).
//
// Phase 1 draws quarter notes and rests (Module 1); Phase 2 adds half and whole notes and rests
// (Module 2). Later phases add flags, beams, ties and dots here. A symbol this file
// cannot draw yet is refused with a clear error rather than drawn wrongly.

import { SLOTS_PER_BAR, SLOTS_PER_BEAT, BEATS_PER_BAR } from './rhythm.js';

// Sizes are in drawing units. The SVG scales to the width it is given,
// so these set proportions, not pixels.
const BAR_WIDTH = 220;   // one bar: narrow enough that 2 bars read well on a phone
const PAD = 8;           // space inside each bar before the first beat and after the last
const SPACE = 10;        // distance between staff lines
const STAFF_TOP = 62;    // room above the staff for stems
const LINE_HEIGHT = 160; // one line of music, counts included
const MID = STAFF_TOP + 2 * SPACE; // the middle staff line, where slashes sit
const COUNT_Y = MID + 2 * SPACE + 40;
const COUNT_SIZE = 26;
const CHORD_ROOM = 40;   // extra room above the staff when chords are shown
const CHORD_SIZE = 26;

const INK = 'var(--og-ink-on-paper, #171717)';
const LINE = 'var(--og-paper-line, #d8d4cb)';
const MUTED = 'var(--og-grey-on-paper, #5f5f5b)';

// Chords are typed by students, so they are escaped before going into the drawing.
function escapeText(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// How many bars fit on one line at a given screen width, so the counts stay readable on a phone.
export function barsPerLine(widthPx) {
  if (widthPx >= 900) return 4;
  return 2;
}

// Where a symbol sits across its bar: the centre of the beat (or eighth) it starts on.
function xOf(slotInBar, barX) {
  const slotW = (BAR_WIDTH - 2 * PAD) / SLOTS_PER_BAR;
  return barX + PAD + slotInBar * slotW + slotW;
}

function staff(x1, x2) {
  let s = '';
  for (let i = 0; i < 5; i++) {
    const y = MID + (i - 2) * SPACE;
    s += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${LINE}" stroke-width="1.5"/>`;
  }
  return s;
}

function barLine(x, final = false) {
  const top = MID - 2 * SPACE, bottom = MID + 2 * SPACE;
  let s = `<line x1="${x}" y1="${top}" x2="${x}" y2="${bottom}" stroke="${INK}" stroke-width="2"/>`;
  if (final) s += `<line x1="${x - 5}" y1="${top}" x2="${x - 5}" y2="${bottom}" stroke="${INK}" stroke-width="2"/>` +
                  `<line x1="${x + 1}" y1="${top}" x2="${x + 1}" y2="${bottom}" stroke="${INK}" stroke-width="5"/>`;
  return s;
}

function timeSignature(x) {
  const style = `font-family="Roboto, sans-serif" font-weight="900" font-size="26" fill="${INK}" text-anchor="middle"`;
  return `<text x="${x}" y="${MID - 2}" ${style}>4</text><text x="${x}" y="${MID + 2 * SPACE - 1}" ${style}>4</text>`;
}

// A filled slash notehead on the middle line, with a stem up from its right edge.
function quarterNote(x) {
  const w = 11, h = SPACE;
  return `<polygon points="${x - w},${MID + h} ${x + 1},${MID + h} ${x + w},${MID - h} ${x - 1},${MID - h}" fill="${INK}"/>` +
         `<line x1="${x + w - 1}" y1="${MID - h + 1}" x2="${x + w - 1}" y2="${MID - h - 34}" stroke="${INK}" stroke-width="2.5"/>`;
}

// The standard quarter rest shape, about three staff spaces tall, centred on the middle line.
function quarterRest(x) {
  const d = 'M -4 -20 L 6 -8 C 1 -3 0 1 5 7 L 7 10 C 0 7 -6 9 -3 16 C -2 18 0 20 1 21 ' +
            'C -7 18 -10 11 -3 8 C -1 7 1 7 2 8 L -6 -2 C -1 -7 0 -11 -4 -20 Z';
  return `<path d="${d}" transform="translate(${x},${MID})" fill="${INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
}

// A hollow slash notehead: half notes (with a stem) and whole notes (without).
function hollowNote(x, stem) {
  const w = 11, h = SPACE;
  let s = `<polygon class="hollow" points="${x - w},${MID + h} ${x + 1},${MID + h} ${x + w},${MID - h} ${x - 1},${MID - h}" ` +
          `fill="#ffffff" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;
  if (stem) s += `<line x1="${x + w - 1}" y1="${MID - h + 1}" x2="${x + w - 1}" y2="${MID - h - 34}" stroke="${INK}" stroke-width="2.5"/>`;
  return s;
}

// A half rest sits on top of the middle line; a whole rest hangs below the fourth line.
function halfRest(x) {
  return `<rect class="half-rest" x="${x - 9}" y="${MID - 6}" width="18" height="6" fill="${INK}"/>`;
}
function wholeRest(x) {
  return `<rect class="whole-rest" x="${x - 9}" y="${MID - SPACE}" width="18" height="6" fill="${INK}"/>`;
}

function drawSymbol(piece, barX) {
  const x = xOf(piece.start % SLOTS_PER_BAR, barX);
  const what = `${piece.symbol} ${piece.kind}`;
  switch (what) {
    case 'quarter note': return quarterNote(x);
    case 'quarter rest': return quarterRest(x);
    case 'half note': return hollowNote(x, true);
    case 'whole note': return hollowNote(x, false);
    case 'half rest': return halfRest(x);
    // A whole rest fills the bar, so it is drawn in the middle of the bar.
    case 'whole rest': return wholeRest(barX + BAR_WIDTH / 2);
    default:
      throw new Error(`Drawing a ${what} is not built yet (it arrives in a later phase)`);
  }
}

// The counts under each beat. Every beat is counted with its number, with no brackets: a beat
// where a note starts is bold, and a beat that is held or rested is in lighter grey.
export function beatCounts(pieces, bars) {
  const counts = [];
  for (let i = 0; i < bars * BEATS_PER_BAR; i++) counts.push(null);
  for (const p of pieces) {
    for (let s = p.start; s < p.start + p.length; s++) {
      if (s % SLOTS_PER_BEAT !== 0) continue;
      const beat = s / SLOTS_PER_BEAT;
      const number = (beat % BEATS_PER_BAR) + 1;
      if (p.kind === 'rest') counts[beat] = { text: `${number}`, rest: true };
      else if (s === p.start) counts[beat] = { text: `${number}`, rest: false };
      // A beat a note rings through is still counted, in a lighter style: "1 2" for a half note.
      else counts[beat] = { text: `${number}`, rest: false, held: true };
    }
  }
  return counts;
}

// Draw a whole exercise. Returns SVG markup: one <svg> per line of music,
// so lines can wrap and each scales to the full width of the page.
export function renderExercise(pieces, bars, { widthPx = 375, countsOn = true, chords = [] } = {}) {
  const hasChords = chords.some(c => c && c.trim());
  const top = hasChords ? CHORD_ROOM : 0;
  const perLine = Math.min(barsPerLine(widthPx), bars);
  const counts = beatCounts(pieces, bars);
  let html = '';
  for (let first = 0; first < bars; first += perLine) {
    const lineBars = Math.min(perLine, bars - first);
    const sigW = 34; // kept on every line so all bars are the same width
    const width = sigW + lineBars * BAR_WIDTH + 8;
    let s = staff(4, width - 4);
    if (first === 0) s += timeSignature(4 + 16);
    for (let b = 0; b < lineBars; b++) {
      const bar = first + b;
      const barX = 4 + sigW + b * BAR_WIDTH;
      if (b === 0) s += barLine(barX);
      s += barLine(barX + BAR_WIDTH, bar === bars - 1);
      for (const p of pieces) {
        if (Math.floor(p.start / SLOTS_PER_BAR) === bar) s += drawSymbol(p, barX);
      }
      if (countsOn) {
        for (let beat = 0; beat < BEATS_PER_BAR; beat++) {
          const c = counts[bar * BEATS_PER_BAR + beat];
          if (!c) continue;
          const x = xOf(beat * SLOTS_PER_BEAT, barX);
          s += `<text class="count" data-beat="${bar * BEATS_PER_BAR + beat}" x="${x}" y="${COUNT_Y}" text-anchor="middle" font-family="Roboto, sans-serif" ` +
               `font-size="${COUNT_SIZE}" font-weight="${c.rest || c.held ? 400 : 700}" fill="${c.rest || c.held ? MUTED : INK}">${c.text}</text>`;
        }
      }
    }
    if (hasChords) {
      for (let b = 0; b < lineBars; b++) {
        const barX = 4 + sigW + b * BAR_WIDTH;
        const parts = (chords[first + b] || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
        // One chord sits at beat 1; a second chord in the bar sits at beat 3 (spec 8).
        parts.forEach((chord, i) => {
          const x = xOf(i * 4, barX) - 10;
          s += `<text class="chord" x="${x}" y="${-top + CHORD_SIZE + 4}" font-family="Roboto, sans-serif" ` +
               `font-size="${CHORD_SIZE}" font-weight="700" fill="${INK}">${escapeText(chord)}</text>`;
        });
      }
    }
    const label = counts.slice(first * BEATS_PER_BAR, (first + lineBars) * BEATS_PER_BAR)
      .map(c => c ? c.text : '').join(' ');
    const chordLabel = hasChords ? ` Chords: ${chords.slice(first, first + lineBars).map(c => c || '-').join(', ')}.` : '';
    html += `<svg class="line" viewBox="0 ${-top} ${width} ${LINE_HEIGHT + top}" xmlns="http://www.w3.org/2000/svg" ` +
            `role="img" aria-label="${escapeText(`Bars ${first + 1} to ${first + lineBars}: ${label}.${chordLabel}`)}">${s}</svg>`;
  }
  return html;
}
