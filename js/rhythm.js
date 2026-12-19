// Task 1.1 - The rhythm model.
//
// A rhythm is a list of SOUNDS, not symbols (spec section 2).
// Each sound has:
//   start  - its first slot, counted in eighth notes from the start of the exercise
//            (slot 0 = beat 1 of bar 1, slot 1 = + of 1, slot 2 = beat 2 ... slot 8 = beat 1 of bar 2)
//   length - how many eighth notes it lasts
//   kind   - 'note' or 'rest'
//
// Ties are never stored. A sound that lasts across a beat, the midpoint or a bar line
// is one sound here; notation.js decides how to write it.

export const SLOTS_PER_BEAT = 2;
export const BEATS_PER_BAR = 4;
export const SLOTS_PER_BAR = SLOTS_PER_BEAT * BEATS_PER_BAR; // 8 eighth slots in a bar of 4/4

export function note(start, length) {
  return { start, length, kind: 'note' };
}

export function rest(start, length) {
  return { start, length, kind: 'rest' };
}

// Join rests that follow each other into one silence.
// Silence is one sound however long it lasts, so the notation rule can write it with
// the largest rests the preset allows: two quarter rests on beats 1 and 2 become a
// half rest once half rests are switched on (Module 2), and stay two quarter rests in Module 1.
export function joinRests(sounds) {
  const out = [];
  for (const s of sounds) {
    const last = out[out.length - 1];
    if (last && last.kind === 'rest' && s.kind === 'rest' && last.start + last.length === s.start) {
      last.length += s.length;
    } else {
      out.push({ ...s });
    }
  }
  return out;
}

// Check that a rhythm is well formed: sounds in order, no gaps, no overlaps,
// and filling exactly the given number of bars.
export function checkRhythm(sounds, bars) {
  let pos = 0;
  for (const s of sounds) {
    if (s.start !== pos) throw new Error(`Gap or overlap at slot ${pos}: next sound starts at ${s.start}`);
    if (!(s.length > 0)) throw new Error(`Sound at slot ${s.start} has no length`);
    if (s.kind !== 'note' && s.kind !== 'rest') throw new Error(`Sound at slot ${s.start} is neither note nor rest`);
    pos += s.length;
  }
  if (pos !== bars * SLOTS_PER_BAR) throw new Error(`Rhythm fills ${pos} slots, expected ${bars * SLOTS_PER_BAR}`);
  return true;
}

// Write a rhythm as counts, e.g. "1 (2) 3 4 | ...". A count in brackets is a rest.
// Used only in tests and for checking by eye: students never see this text. Only beat starts are labelled.
export function toCounts(sounds, bars) {
  const slots = new Array(bars * SLOTS_PER_BAR).fill(null);
  for (const s of sounds) {
    slots[s.start] = s.kind;
    // A rest is counted on every beat it covers: "(1) (2)", not just where the silence starts.
    if (s.kind === 'rest') {
      for (let i = s.start; i < s.start + s.length; i++) if (i % SLOTS_PER_BEAT === 0) slots[i] = 'rest';
    }
  }
  const bar = [];
  const out = [];
  for (let i = 0; i < slots.length; i++) {
    const beat = Math.floor((i % SLOTS_PER_BAR) / SLOTS_PER_BEAT) + 1;
    const label = i % SLOTS_PER_BEAT === 0 ? `${beat}` : '+';
    if (slots[i] === 'note') bar.push(label);
    else if (slots[i] === 'rest') bar.push(`(${label})`);
    if ((i + 1) % SLOTS_PER_BAR === 0) { out.push(bar.join(' ')); bar.length = 0; }
  }
  return out.join(' | ');
}
