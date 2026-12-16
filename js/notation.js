// Task 1.3 - The notation rule (spec section 4, strict convention).
//
// Turns sounds into the symbols that are written on the page.
// For each sound, starting at its first slot, it repeatedly writes the LARGEST symbol that:
//   1. fits in what is left of the sound,
//   2. is allowed to start at the current position (table 4.1),
//   3. does not cross a bar line,
//   4. is switched on in the current preset.
// Note pieces are tied to the next piece of the same sound. Rests are never tied.
//
// The full rule is written now, although Module 1 only uses quarter notes and quarter rests,
// so later phases switch symbols on rather than rewriting this file.

import { SLOTS_PER_BAR } from './rhythm.js';

// Every symbol, largest first. Length is in eighth notes.
// startsAt lists the slots within a bar where the symbol may start (table 4.1):
// slot 0 = beat 1, 2 = beat 2, 4 = beat 3 (the midpoint), 6 = beat 4; odd slots are the +.
export const SYMBOLS = [
  { name: 'whole',          length: 8, startsAt: [0] },
  { name: 'dotted-half',    length: 6, startsAt: [0] },
  { name: 'half',           length: 4, startsAt: [0, 4] },
  { name: 'dotted-quarter', length: 3, startsAt: [0, 4] },
  { name: 'quarter',        length: 2, startsAt: [0, 2, 4, 6] },
  { name: 'eighth',         length: 1, startsAt: [0, 1, 2, 3, 4, 5, 6, 7] },
];

// Which symbols a preset switches on, separately for notes and rests.
// Module 1 writes every rest as a quarter rest (spec 4.5); half and whole rests arrive in Module 2.
export const SYMBOL_SETS = {
  module1: {
    note: ['quarter'],
    rest: ['quarter'],
  },
  module2: {
    note: ['whole', 'half', 'quarter'],
    rest: ['whole', 'half', 'quarter'],
  },
  module3: {
    note: ['whole', 'half', 'quarter', 'eighth'],
    rest: ['whole', 'half', 'quarter', 'eighth'],
  },
  // Modules 4 (ties) use the module 3 set: ties need no new symbols.
  module5: {
    note: ['whole', 'dotted-half', 'half', 'dotted-quarter', 'quarter', 'eighth'],
    rest: ['whole', 'half', 'quarter', 'eighth'],
  },
};

// Split one sound into written symbols.
export function splitSound(sound, enabled) {
  const allowed = SYMBOLS.filter(sym => enabled[sound.kind].includes(sym.name));
  const pieces = [];
  let pos = sound.start;
  let left = sound.length;
  while (left > 0) {
    const inBar = pos % SLOTS_PER_BAR;
    const toBarLine = SLOTS_PER_BAR - inBar;
    const sym = allowed.find(s =>
      s.length <= left &&
      s.length <= toBarLine &&
      s.startsAt.includes(inBar)
    );
    if (!sym) {
      throw new Error(`No ${sound.kind} symbol can be written at slot ${pos} with ${left} eighth(s) left. ` +
        `Switched on: ${enabled[sound.kind].join(', ')}`);
    }
    pieces.push({ start: pos, length: sym.length, symbol: sym.name, kind: sound.kind, tie: false });
    pos += sym.length;
    left -= sym.length;
  }
  if (sound.kind === 'note') {
    for (let i = 0; i < pieces.length - 1; i++) pieces[i].tie = true;
  }
  return pieces;
}

// Split a whole rhythm. Returns the written symbols in order.
export function writeRhythm(sounds, enabled) {
  return sounds.flatMap(s => splitSound(s, enabled));
}

// A short text form of written symbols, used in tests and for checking by eye:
// "Q~Q" is two tied quarter notes, "q" a quarter rest, "H" a half note, "dQ" a dotted quarter.
const SHORT = {
  'whole': 'W', 'dotted-half': 'dH', 'half': 'H', 'dotted-quarter': 'dQ', 'quarter': 'Q', 'eighth': 'E',
};
export function describe(pieces) {
  let out = '';
  pieces.forEach((p, i) => {
    let s = SHORT[p.symbol];
    if (p.kind === 'rest') s = s.toLowerCase();
    out += s;
    if (i < pieces.length - 1) out += p.tie ? '~' : ' ';
  });
  return out;
}
