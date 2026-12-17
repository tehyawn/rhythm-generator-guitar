// Tasks 1.5 to 1.7 - Playback, tempo and faders (spec section 7).
//
// Two parts:
//  - buildTimeline(): works out WHEN each sound plays, as beats and slots. Pure, so it is tested.
//  - Player: plays a timeline with the Web Audio API, using a look-ahead scheduler.
//    Browser timers drift, so sounds are booked on the audio clock about 0.1 s ahead.
//
// Sounds are synthesised, so there are no audio files to load:
//  - click: a short tone, higher on beat 1 of each bar
//  - muted stroke: a short percussive "chk" (filtered noise)
//  - open stroke: a strummed chord that rings for the note's full length, then stops
//    exactly where the rest begins, as the course teaches

import { SLOTS_PER_BAR, SLOTS_PER_BEAT, BEATS_PER_BAR } from './rhythm.js';

export const TEMPO_MIN = 40;
export const TEMPO_MAX = 160;

export function clampTempo(bpm) {
  const n = Math.round(Number(bpm));
  if (!Number.isFinite(n)) return 60;
  return Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, n));
}

// A fader from 0 to 100 sets the volume on a curve, so the middle of the fader sounds like the middle.
export function faderToGain(value) {
  const v = Math.min(100, Math.max(0, Number(value) || 0)) / 100;
  return v * v;
}

// Everything that happens in one pass of the exercise, in slots (eighth notes) from the start,
// count-in first. One pass = countIn bars of click only, then the exercise with click.
// When looping, only the exercise repeats: the count-in plays once.
export function buildTimeline(sounds, bars, { countIn = 1 } = {}) {
  const countInSlots = countIn * SLOTS_PER_BAR;
  const clicks = [];
  for (let beat = 0; beat < (countIn + bars) * BEATS_PER_BAR; beat++) {
    clicks.push({ slot: beat * SLOTS_PER_BEAT, accent: beat % BEATS_PER_BAR === 0, countIn: beat < countIn * BEATS_PER_BAR });
  }
  const notes = sounds
    .filter(s => s.kind === 'note')
    .map(s => ({ slot: countInSlots + s.start, length: s.length }));
  return { countInSlots, exerciseSlots: bars * SLOTS_PER_BAR, clicks, notes };
}

export function secondsPerSlot(bpm) {
  return 60 / clampTempo(bpm) / SLOTS_PER_BEAT;
}

// ---------------------------------------------------------------------------------------------
// The player. Runs in the browser only.

const LOOKAHEAD = 0.12;  // seconds of sound booked ahead
const TICK_MS = 25;      // how often the scheduler wakes up

// An open E minor chord, low to high (Hz), for the open-stroke sound.
// The chords typed over the bars are display only for now (spec 8).
const OPEN_CHORD = [82.41, 123.47, 164.81, 196.0, 246.94, 329.63];

export class Player {
  constructor() {
    this.ctx = null;
    this.playing = false;
    this.bpm = 60;
    this.stroke = 'muted';
    this.clickLevel = 80;
    this.rhythmLevel = 80;
    this.onBeat = null;   // called with (beatIndex, isCountIn) as each beat sounds, for highlighting
    this.onStop = null;
  }

  // Audio can only start from a tap or click. Call this from the Play button's handler.
  async unlock() {
    if (!this.ctx) {
      // On iPhone, ask for 'playback' so sound plays even with the ring/silent switch on silent.
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* not supported */ }
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.clickBus = this.ctx.createGain();
      this.rhythmBus = this.ctx.createGain();
      this.clickBus.connect(this.ctx.destination);
      this.rhythmBus.connect(this.ctx.destination);
      this.noise = this.makeNoise();
      this.setClickLevel(this.clickLevel);
      this.setRhythmLevel(this.rhythmLevel);
    }
    if (this.ctx.state !== 'running') await this.ctx.resume();
  }

  setClickLevel(v) {
    this.clickLevel = v;
    if (this.clickBus) this.clickBus.gain.setTargetAtTime(faderToGain(v), this.ctx.currentTime, 0.02);
  }

  setRhythmLevel(v) {
    this.rhythmLevel = v;
    if (this.rhythmBus) this.rhythmBus.gain.setTargetAtTime(faderToGain(v), this.ctx.currentTime, 0.02);
  }

  // Tempo can change while playing: the change applies from the next unbooked slot.
  setTempo(bpm) { this.bpm = clampTempo(bpm); }

  async play(timeline, { loop = true } = {}) {
    await this.unlock();
    this.stop();
    this.timeline = timeline;
    this.loop = loop;
    this.playing = true;
    this.nextSlot = 0;                         // the next slot to book, counted from the very start
    this.nextTime = this.ctx.currentTime + 0.08;
    this.booked = [];
    this.timer = setInterval(() => this.schedule(), TICK_MS);
    this.schedule();
  }

  stop() {
    if (!this.playing) return;
    this.playing = false;
    clearInterval(this.timer);
    const now = this.ctx.currentTime;
    for (const node of this.booked) {
      try { node.gain.cancelScheduledValues(now); node.gain.setTargetAtTime(0, now, 0.01); } catch (e) { /* already ended */ }
    }
    this.booked = [];
    for (const t of this.uiTimers || []) clearTimeout(t);
    this.uiTimers = [];
    if (this.onStop) this.onStop();
  }

  // Book every slot that falls inside the look-ahead window.
  schedule() {
    const tl = this.timeline;
    while (this.playing && this.nextTime < this.ctx.currentTime + LOOKAHEAD) {
      // Which slot of which pass is this? Pass 0 includes the count-in; later passes are the exercise only.
      let slotInPass = this.nextSlot;
      if (this.nextSlot >= tl.countInSlots + tl.exerciseSlots) {
        if (!this.loop) { this.finishAt(this.nextTime); return; }
        slotInPass = tl.countInSlots + ((this.nextSlot - tl.countInSlots) % tl.exerciseSlots);
      }
      const t = this.nextTime;
      const step = secondsPerSlot(this.bpm);

      const click = tl.clicks.find(c => c.slot === slotInPass);
      if (click) {
        this.playClick(t, click.accent);
        this.atTime(t, () => this.onBeat && this.onBeat(
          (slotInPass - tl.countInSlots) / SLOTS_PER_BEAT, click.countIn));
      }
      const n = tl.notes.find(x => x.slot === slotInPass);
      if (n) {
        if (this.stroke === 'open') this.playOpen(t, n.length * step);
        else this.playMuted(t);
      }
      this.nextSlot += 1;
      this.nextTime += step;
    }
  }

  finishAt(time) {
    clearInterval(this.timer);
    this.atTime(time, () => this.stop());
  }

  // Run a screen update when the audio clock reaches a time.
  atTime(time, fn) {
    const ms = Math.max(0, (time - this.ctx.currentTime) * 1000);
    this.uiTimers = this.uiTimers || [];
    this.uiTimers.push(setTimeout(fn, ms));
  }

  playClick(t, accent) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.frequency.value = accent ? 2000 : 1400;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(accent ? 0.9 : 0.6, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(g).connect(this.clickBus);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  makeNoise() {
    const len = this.ctx.sampleRate * 0.3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  playMuted(t) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const band = this.ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1800;
    band.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1.4, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(band).connect(g).connect(this.rhythmBus);
    src.start(t);
    src.stop(t + 0.1);
    this.booked.push(g);
  }

  // A downward strum: six strings, a few milliseconds apart, ringing until the note ends.
  playOpen(t, duration) {
    const end = t + duration;
    const tone = this.ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 2600;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.35, t + 0.01);
    g.gain.setTargetAtTime(0.12, t + 0.01, 0.4);     // natural decay while it rings
    g.gain.setTargetAtTime(0, end - 0.015, 0.008);   // stop it as the note ends, like muting on the rest
    tone.connect(g).connect(this.rhythmBus);
    OPEN_CHORD.forEach((f, i) => {
      const start = t + i * 0.012;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const s = this.ctx.createGain();
      s.gain.setValueAtTime(0, start);
      s.gain.linearRampToValueAtTime(0.5, start + 0.004);
      s.gain.setTargetAtTime(0.25, start + 0.004, 0.25);
      osc.connect(s).connect(tone);
      osc.start(start);
      osc.stop(end + 0.1);
    });
    this.booked.push(g);
  }
}
