import type { Sound } from '../types';

type Run = { source: AudioBufferSourceNode; soundId: string; token: number };

/**
 * Thin wrapper around the Web Audio API: one AudioContext, one master gain,
 * decoded buffers cached by URL so triggering a pad is just `source.start()`.
 * Exposes a subscribable snapshot of "which sounds are playing" for the UI.
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private volume = 0.7;
  private buffers = new Map<string, Promise<AudioBuffer>>();
  private active = new Set<Run>();
  private seq = 0;
  private stopPreview: (() => void) | null = null;

  private snapshot: ReadonlyMap<string, number> = new Map();
  private listeners = new Set<() => void>();

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  };
  /** soundId -> token of its newest run; absent when not playing. */
  getSnapshot = () => this.snapshot;

  private ensure() {
    if (!this.ctx || !this.master) {
      this.ctx = new AudioContext({ latencyHint: 'interactive' });
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return { ctx: this.ctx, master: this.master };
  }

  private refresh() {
    const next = new Map<string, number>();
    for (const run of this.active) next.set(run.soundId, Math.max(next.get(run.soundId) ?? 0, run.token));
    this.snapshot = next;
    this.listeners.forEach((fn) => fn());
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.015);
  }

  load(url: string): Promise<AudioBuffer> {
    let p = this.buffers.get(url);
    if (!p) {
      p = fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(`Could not load ${url}`);
          return r.arrayBuffer();
        })
        .then((data) => this.ensureDecoder().decodeAudioData(data));
      p.catch(() => this.buffers.delete(url));
      this.buffers.set(url, p);
    }
    return p;
  }

  // decodeAudioData works on a suspended context, so we can preload before any gesture.
  private ensureDecoder() {
    return (this.ctx ??= new AudioContext({ latencyHint: 'interactive' }));
  }

  preload(sounds: Sound[]) {
    for (const s of sounds) void this.load(s.audioUrl).catch(() => {});
  }

  async play(sound: Sound, overlap: boolean) {
    const { ctx, master } = this.ensure();
    const buffer = await this.load(sound.audioUrl);
    if (!overlap) this.stopAll();

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(master);
    const run: Run = { source, soundId: sound.id, token: ++this.seq };
    source.onended = () => {
      this.active.delete(run);
      this.refresh();
    };
    this.active.add(run);
    source.start();
    this.refresh();
  }

  stopAll() {
    for (const run of this.active) {
      run.source.onended = null;
      try {
        run.source.stop();
      } catch {
        /* already stopped */
      }
    }
    this.active.clear();
    this.stopPreview?.();
    this.refresh();
  }

  /** Plays part of an in-memory buffer (upload trimming). Returns a stop function. */
  preview(buffer: AudioBuffer, start: number, end: number, onEnd: () => void): () => void {
    this.stopPreview?.();
    const { ctx, master } = this.ensure();
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(master);
    const stop = () => {
      source.onended = null;
      try {
        source.stop();
      } catch {
        /* already stopped */
      }
      if (this.stopPreview === stop) this.stopPreview = null;
    };
    source.onended = () => {
      if (this.stopPreview === stop) this.stopPreview = null;
      onEnd();
    };
    source.start(0, start, Math.max(0.01, end - start));
    this.stopPreview = stop;
    return stop;
  }
}

export const engine = new AudioEngine();
