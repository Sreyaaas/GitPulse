/**
 * The groovebox. A contribution calendar is already a step sequencer:
 * seven rows of instruments, one column per week. No samples, all synthesis.
 */
export type KitName = "bells" | "disco" | "arcade" | "acid";
export const KITS: { id: KitName; name: string }[] = [
  { id: "bells", name: "Bells" },
  { id: "disco", name: "Disco" },
  { id: "arcade", name: "Arcade" },
  { id: "acid", name: "Acid" },
];
/** Row order matches the calendar: Sunday first. */
export const ROW_SOUNDS = ["Lead", "Kick", "Hat", "Clap", "Bass", "Chord", "Pluck"];

export interface Song {
  grid: number[][];
  bpm: number;
  root: number;
  kit: KitName;
}

const VOL = [0, 0.32, 0.55, 0.8, 1];
/** i - VI - III - VII, one chord every four weeks. */
const CHORDS = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]];
const PENTA = [0, 3, 5, 7, 10, 12, 15, 17];
const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();
function noise(ctx: BaseAudioContext): AudioBuffer {
  let b = noiseCache.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseCache.set(ctx, b);
  }
  return b;
}

interface Voice {
  ctx: BaseAudioContext;
  out: AudioNode;
  t: number;
  bend: number;
}
interface ToneOptions {
  attack?: number;
  to?: number;
  cutoff?: number;
  q?: number;
}

function tone(v: Voice, type: OscillatorType, freq: number, gain: number, dur: number, opt: ToneOptions = {}) {
  const { ctx, out, t } = v;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq * v.bend, t);
  if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to * v.bend, t + dur * 0.5);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t + (opt.attack ?? 0.004));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (opt.cutoff) {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.Q.value = opt.q ?? 1;
    f.frequency.setValueAtTime(opt.cutoff, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(120, opt.cutoff * 0.2), t + dur);
    o.connect(f).connect(g).connect(out);
  } else o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function hiss(v: Voice, type: BiquadFilterType, freq: number, gain: number, dur: number, q = 1) {
  const { ctx, out, t } = v;
  const s = ctx.createBufferSource();
  s.buffer = noise(ctx);
  s.playbackRate.value = v.bend;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.5, dur + 0.02);
}

/** Plays one square of the calendar. */
export function hit(
  ctx: BaseAudioContext, out: AudioNode, t: number,
  row: number, col: number, level: number,
  song: Pick<Song, "root" | "kit">, bend = 1,
) {
  const vel = VOL[level] ?? 0;
  if (!vel) return;
  const v: Voice = { ctx, out, t, bend };
  const chord = CHORDS[Math.floor(col / 4) % 4];
  const { root, kit } = song;
  switch (row) {
    case 1:
      tone(v, kit === "arcade" ? "triangle" : "sine", 150, 0.85 * vel, 0.3, { to: 44 });
      break;
    case 2:
      hiss(v, "highpass", kit === "arcade" ? 5000 : 8200, 0.24 * vel, col % 4 === 2 && level > 2 ? 0.2 : 0.05);
      break;
    case 3:
      hiss(v, "bandpass", kit === "disco" ? 1300 : 1900, 0.62 * vel, 0.17, 0.9);
      if (kit !== "disco") tone(v, "triangle", 210, 0.22 * vel, 0.1, { to: 130 });
      break;
    case 4:
      tone(v, kit === "bells" ? "triangle" : kit === "arcade" ? "square" : "sawtooth",
        hz(root - 12 + chord[0] + (level === 4 ? 12 : 0)), 0.36 * vel, 0.26,
        { cutoff: kit === "acid" ? 2200 : 900, q: kit === "acid" ? 13 : 2 });
      break;
    case 5:
      chord.forEach((n) =>
        tone(v, kit === "bells" ? "triangle" : "sawtooth", hz(root + 12 + n), 0.1 * vel, kit === "disco" ? 0.18 : 0.42, { cutoff: 2600, attack: 0.008 }));
      break;
    default: {
      const n = PENTA[(col * 3 + level * 2 + row) % PENTA.length];
      const f = hz(root + (row === 0 ? 24 : 12) + n);
      if (kit === "acid") tone(v, "sawtooth", f, 0.09 * vel, 0.34, { cutoff: 3600, q: 7 });
      else tone(v, kit === "arcade" ? "square" : kit === "disco" ? "triangle" : "sine", f, (kit === "arcade" ? 0.08 : 0.17) * vel, 0.34);
      if (kit === "bells") tone(v, "sine", f * 2.76, 0.05 * vel, 0.16);
    }
  }
}

/** Kick, clap and bass land on the week, the rest in between, so a full column still grooves. */
const LATE = [true, false, true, false, false, true, true];
const played = new WeakMap<number[][], number[]>();
/**
 * The weeks worth playing, in order. Starts at the first active week and keeps
 * at most two empty weeks in a row, so a quiet half-year is a breath and not
 * eight seconds of silence.
 */
export function playlist(grid: number[][]): number[] {
  let list = played.get(grid);
  if (list) return list;
  list = [];
  const cols = grid[0]?.length ?? 0;
  let rests = 0;
  for (let c = 0; c < cols; c++) {
    if (grid.some((r) => r[c] > 0)) rests = 0;
    else if (!list.length || ++rests > 2) continue;
    list.push(c);
  }
  if (!list.length) list = Array.from({ length: cols }, (_, c) => c);
  played.set(grid, list);
  return list;
}

/** Maps a running step count to a calendar column. */
export function columnAt(grid: number[][], step: number): number {
  const list = playlist(grid);
  return list[step % list.length];
}

/** Steps for a shareable clip: whole loops, at least 32 steps (about eight seconds). */
export function clipSteps(grids: number[][][]): number {
  const n = Math.max(...grids.map((g) => playlist(g).length), 1);
  return n * Math.ceil(32 / n);
}

export const stepSeconds = (bpm: number) => 60 / bpm / 2;

function bus(ctx: BaseAudioContext): { input: GainNode; output: AudioNode } {
  const input = ctx.createGain();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 5;
  const delay = ctx.createDelay(1);
  const fb = ctx.createGain();
  const wet = ctx.createGain();
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 900;
  delay.delayTime.value = 0.23;
  fb.gain.value = 0.32;
  wet.gain.value = 0.2;
  input.connect(comp);
  input.connect(hp).connect(delay).connect(wet).connect(comp);
  delay.connect(fb).connect(delay);
  return { input, output: comp };
}

let shared: AudioContext | null = null;
export function audio(): AudioContext {
  if (!shared) shared = new AudioContext();
  if (shared.state !== "running") void shared.resume();
  return shared;
}

export class Deck {
  song: Song;
  muted = new Set<number>();
  playing = false;
  col = -1;
  private onCol: (col: number) => void = () => {};
  private onStop: () => void = () => {};
  private out: GainNode | null = null;
  private end: AudioNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private raf = 0;
  private next = 0;
  private step = 0;
  private rate = 1;
  private braking = false;
  private volume = 1;
  private queue: { t: number; col: number }[] = [];

  constructor(song: Song) {
    this.song = song;
  }

  private ensure(): GainNode {
    if (!this.out) {
      const ctx = audio();
      const b = bus(ctx);
      b.output.connect(ctx.destination);
      this.out = b.input;
      this.end = b.output;
      this.out.gain.value = this.volume;
    }
    return this.out;
  }

  load(song: Song) {
    this.song = song;
  }

  mute(rows: number[]) {
    this.muted = new Set(rows);
  }

  onStep(fn: (col: number) => void) {
    this.onCol = fn;
  }

  onEnd(fn: () => void) {
    this.onStop = fn;
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.out) this.out.gain.setTargetAtTime(v, audio().currentTime, 0.02);
  }

  play(at?: number) {
    if (this.playing) return;
    const ctx = audio();
    this.ensure();
    this.playing = true;
    this.braking = false;
    this.rate = 1;
    this.queue = [];
    this.next = at ?? ctx.currentTime + 0.08;
    this.timer = setInterval(() => this.pump(), 25);
    this.pump();
    const draw = () => {
      const now = ctx.currentTime;
      let col = -1;
      while (this.queue.length && this.queue[0].t <= now) col = this.queue.shift()!.col;
      if (col >= 0) {
        this.col = col;
        this.onCol(col);
      }
      if (this.playing) this.raf = requestAnimationFrame(draw);
    };
    this.raf = requestAnimationFrame(draw);
  }

  private pump() {
    const ctx = audio();
    const out = this.ensure();
    // Timers stall in background tabs: skip ahead instead of firing a burst of late notes.
    if (this.next < ctx.currentTime - 0.3) this.next = ctx.currentTime + 0.05;
    while (this.playing && this.next < ctx.currentTime + 0.12) {
      const cols = this.song.grid[0]?.length ?? 0;
      if (!cols) return this.stop();
      const c = columnAt(this.song.grid, this.step);
      const len = stepSeconds(this.song.bpm) / this.rate;
      for (let row = 0; row < 7; row++) {
        if (this.muted.has(row)) continue;
        hit(ctx, out, this.next + (LATE[row] ? len / 2 : 0), row, c, this.song.grid[row][c], this.song, this.rate);
      }
      this.queue.push({ t: this.next, col: c });
      this.next += len;
      this.step++;
      if (this.braking) {
        this.rate *= 0.72;
        if (this.rate < 0.22) this.stop();
      }
    }
  }

  stop() {
    if (!this.playing) return;
    this.playing = false;
    if (this.timer) clearInterval(this.timer);
    cancelAnimationFrame(this.raf);
    this.onStop();
  }

  /** Drags the platter to a halt, like cutting the motor. */
  brake() {
    if (this.playing) this.braking = true;
  }

  seek(col: number) {
    this.step = Math.max(0, col);
  }

  tap(row: number, col: number, level: number) {
    const out = this.ensure();
    hit(audio(), out, audio().currentTime + 0.005, row, col, level, this.song);
  }

  destroy() {
    this.onCol = this.onStop = () => {};
    this.stop();
    this.end?.disconnect();
    this.out = this.end = null;
  }
}

const now = (delay = 0): Voice => {
  const ctx = audio();
  return { ctx, out: ctx.destination, t: ctx.currentTime + delay, bend: 1 };
};

/** A short burst of vinyl friction. `speed` is roughly -1 to 1. */
export function scratch(speed: number) {
  const s = Math.min(1, Math.abs(speed));
  const up = speed > 0;
  hiss(now(), "bandpass", (up ? 900 : 520) + s * 2200, 0.1 + s * 0.3, 0.09, 3.5);
  tone(now(), "sawtooth", up ? 120 + s * 260 : 320 - s * 120, 0.05 * s + 0.01, 0.08, { to: up ? 380 + s * 300 : 90, cutoff: 1800 });
}

export function airhorn() {
  [0, 0.17, 0.34, 0.6].forEach((d, i) =>
    [466, 554, 699].forEach((f) => tone(now(d), "sawtooth", f, 0.07, i === 3 ? 0.8 : 0.14, { attack: 0.01, to: f * 0.97, cutoff: 4500, q: 2 })));
}

export function jingle() {
  [0, 4, 7, 12, 16].forEach((n, i) => tone(now(i * 0.075), "triangle", hz(69 + n), 0.16, 0.3));
}

export function blip(i: number) {
  tone(now(), "triangle", hz(57 + PENTA[i % PENTA.length] + 12), 0.14, 0.25);
}

export interface Part {
  song: Song;
  gain: number;
  muted?: Set<number>;
}

/** Schedules a whole pass at once into the given outputs. All parts must share a tempo. */
export function perform(parts: Part[], steps: number, outputs: AudioNode[]) {
  const ctx = audio();
  const step = stepSeconds(parts[0].song.bpm);
  const start = ctx.currentTime + 0.25;
  const ends = parts.map(({ song, gain, muted }) => {
    const b = bus(ctx);
    b.input.gain.value = gain;
    outputs.forEach((o) => b.output.connect(o));
    for (let s = 0; s < steps; s++) {
      const c = columnAt(song.grid, s);
      for (let row = 0; row < 7; row++)
        if (!muted?.has(row)) hit(ctx, b.input, start + s * step + (LATE[row] ? step / 2 : 0), row, c, song.grid[row][c], song);
    }
    return b.output;
  });
  return { start, step, end: start + steps * step, stop: () => ends.forEach((e) => e.disconnect()) };
}

/** Renders one full pass of the year to a 16-bit stereo WAV. */
export async function renderWav(song: Song, muted: Set<number>): Promise<Blob> {
  const rate = 44100;
  const cols = clipSteps([song.grid]);
  const len = stepSeconds(song.bpm);
  const ctx = new OfflineAudioContext(2, Math.ceil((cols * len + 1.2) * rate), rate);
  const b = bus(ctx);
  b.output.connect(ctx.destination);
  for (let c = 0; c < cols; c++)
    for (let row = 0; row < 7; row++)
      if (!muted.has(row)) hit(ctx, b.input, 0.02 + c * len + (LATE[row] ? len / 2 : 0), row, columnAt(song.grid, c), song.grid[row][columnAt(song.grid, c)], song);
  const buf = await ctx.startRendering();
  const L = buf.getChannelData(0);
  const R = buf.getChannelData(1);
  const view = new DataView(new ArrayBuffer(44 + L.length * 4));
  const str = (o: number, s: string) => [...s].forEach((ch, i) => view.setUint8(o + i, ch.charCodeAt(0)));
  str(0, "RIFF");
  view.setUint32(4, 36 + L.length * 4, true);
  str(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  str(36, "data");
  view.setUint32(40, L.length * 4, true);
  for (let i = 0; i < L.length; i++) {
    view.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
    view.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true);
  }
  return new Blob([view], { type: "audio/wav" });
}
