// Task 1.11 - Chords over each bar (spec section 8).
//
// Students type chord symbols over the rhythm. A bar holds one chord, or two (changing on beat 3).
// A chord typed in one bar carries forward to the empty bars after it, but is only written
// where it was typed, as on a chord chart. Chords are display only for now: playback is unchanged.

// Root A-G with # or b, then quality and extensions in common chart spelling, then an optional
// slash bass. Accepts F, Ab, Em, G7, Cmaj7, Am7, Fm7b5, Bdim, Eaug, Dsus4, Cadd9, G/B, C#m7, Bbmaj9...
const CHORD = /^[A-G](#|b)?(maj|min|m|M|dim|aug|sus|add|°|ø|\+|-|\d|#|b|\(|\))*(\/[A-G](#|b)?)?$/;

export function isChord(text) {
  return CHORD.test(text);
}

// One bar's input, such as "F Ab" or "Em". Returns the chords and any that were not recognised.
// Unrecognised input is kept as typed (spec 8), so nothing the student typed is lost.
export function parseBar(text) {
  const parts = (text || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return { chords: parts, unrecognised: parts.filter(p => !isChord(p)) };
}

// The address form: bars separated by |, two chords in one bar separated by a space.
// "Em|G|D|C"  or  "F Ab|C"  (in a link the space is written + or %20).
export function parseChordParam(param) {
  if (!param) return [];
  return param.split('|').map(bar => bar.trim().split(/\s+/).filter(Boolean).slice(0, 2).join(' '));
}

export function chordsToParam(chords) {
  if (!chords || !chords.some(c => c && c.trim())) return '';
  // Drop empty bars at the end, so the link stays short.
  const list = chords.map(c => (c || '').trim());
  while (list.length && !list[list.length - 1]) list.pop();
  return list.join('|');
}

// Fit the chord list to a number of bars: extra bars are dropped, missing ones are empty.
export function fitChords(chords, bars) {
  const out = (chords || []).slice(0, bars);
  while (out.length < bars) out.push('');
  return out;
}

// The chord sounding in each bar, with chords carried forward into empty bars.
// Used to show the carried chord as a hint in the empty bar's field.
export function carriedChords(chords) {
  let current = '';
  return chords.map(c => {
    const parts = parseBar(c).chords;
    if (parts.length) current = parts[parts.length - 1];
    return parts.length ? null : current || null;
  });
}
