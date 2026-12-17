import { noteFrequency } from './scale.ts';

interface Tone {
  frequency: number;
  /** Glide to this frequency over the length of the tone. */
  endFrequency?: number;
  wave: OscillatorType;
  volume: number;
  seconds: number;
  delay?: number;
  /** How much of the tone goes into the echo, from 0 to 1. */
  echo?: number;
}

const MASTER_VOLUME = 0.55;
const ATTACK_SECONDS = 0.006;
const SILENCE = 0.0001;

/**
 * All sounds are synthesised here with the Web Audio API, so there are no sound files.
 *
 * Browsers only allow sound after the player has touched the page. Until `unlock()` was called from
 * a touch or click, every method quietly does nothing.
 */
export class Sound {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private echo: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.master) this.master.gain.value = enabled ? MASTER_VOLUME : 0;
  }

  /** Call from a touch or click. Also wakes the sound up again after a phone call on iPhone. */
  unlock(): void {
    if (!this.context) this.createOutput();
    this.resume();
  }

  suspend(): void {
    void this.context?.suspend().catch(() => {});
  }

  resume(): void {
    if (this.context && this.context.state !== 'running') void this.context.resume().catch(() => {});
  }

  dot(note: number): void {
    const frequency = noteFrequency(note);
    this.tone({ frequency, wave: 'triangle', volume: 0.32, seconds: 0.3, echo: 0.35 });
    this.tone({ frequency: frequency * 2, wave: 'sine', volume: 0.12, seconds: 0.14 });
  }

  /** A ghost repeats an old note. More ghosts play more softly, so the mix stays clear. */
  ghostNote(note: number, ghostCount: number): void {
    const volume = 0.13 / Math.sqrt(ghostCount);
    this.tone({ frequency: noteFrequency(note), wave: 'sine', volume, seconds: 0.4, echo: 0.6 });
  }

  loopClosed(): void {
    this.tone({ frequency: 190, endFrequency: 62, wave: 'sine', volume: 0.6, seconds: 0.3 });
    this.tone({ frequency: 380, endFrequency: 190, wave: 'triangle', volume: 0.1, seconds: 0.12 });
  }

  nearMiss(): void {
    this.noiseSweep(900, 2600, 0.16, 0.16);
  }

  eraserAppeared(): void {
    this.tone({ frequency: noteFrequency(5), wave: 'sine', volume: 0.14, seconds: 0.3, echo: 0.7 });
    this.tone({ frequency: noteFrequency(8), wave: 'sine', volume: 0.14, seconds: 0.4, delay: 0.09, echo: 0.7 });
  }

  ghostErased(): void {
    [9, 7, 5, 2].forEach((note, index) => {
      const frequency = noteFrequency(note);
      this.tone({ frequency, wave: 'triangle', volume: 0.2, seconds: 0.3, delay: index * 0.055, echo: 0.5 });
    });
    this.noiseSweep(3200, 500, 0.35, 0.12);
  }

  /** The record is stopped by hand: the pitch falls to nothing under a scratch of the needle. */
  died(): void {
    this.tone({ frequency: 420, endFrequency: 45, wave: 'sawtooth', volume: 0.2, seconds: 0.55 });
    this.tone({ frequency: 150, endFrequency: 40, wave: 'sine', volume: 0.6, seconds: 0.4 });
    this.noiseSweep(2400, 200, 0.4, 0.3);
  }

  tap(): void {
    this.tone({ frequency: 520, endFrequency: 700, wave: 'sine', volume: 0.14, seconds: 0.07 });
  }

  newBest(): void {
    [2, 4, 5, 7, 9].forEach((note, index) => {
      const frequency = noteFrequency(note);
      this.tone({ frequency, wave: 'triangle', volume: 0.22, seconds: 0.45, delay: index * 0.09, echo: 0.5 });
    });
  }

  private createOutput(): void {
    // The game must stay playable in a browser without Web Audio.
    if (!('AudioContext' in window)) return;
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = this.enabled ? MASTER_VOLUME : 0;
    // Catches peaks when many sounds play at once.
    const limiter = context.createDynamicsCompressor();
    master.connect(limiter).connect(context.destination);

    // The echo: a delay that feeds a quieter copy back into itself.
    const echo = context.createGain();
    const delay = context.createDelay(1);
    const feedback = context.createGain();
    delay.delayTime.value = 0.25;
    feedback.gain.value = 0.36;
    echo.connect(delay).connect(feedback).connect(delay);
    delay.connect(master);

    const noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    this.context = context;
    this.master = master;
    this.echo = echo;
    this.noise = noise;
  }

  private tone(tone: Tone): void {
    const { context, master, echo } = this;
    if (!this.enabled || !context || !master || !echo || context.state !== 'running') return;
    const start = context.currentTime + (tone.delay ?? 0);
    const end = start + tone.seconds;

    const oscillator = context.createOscillator();
    oscillator.type = tone.wave;
    oscillator.frequency.setValueAtTime(tone.frequency, start);
    if (tone.endFrequency) oscillator.frequency.exponentialRampToValueAtTime(tone.endFrequency, end);

    const volume = this.createEnvelope(context, start, end, tone.volume);
    oscillator.connect(volume).connect(master);
    if (tone.echo) {
      const send = context.createGain();
      send.gain.value = tone.echo;
      volume.connect(send).connect(echo);
    }
    oscillator.start(start);
    oscillator.stop(end);
  }

  private noiseSweep(from: number, to: number, seconds: number, peak: number): void {
    const { context, master, noise } = this;
    if (!this.enabled || !context || !master || !noise || context.state !== 'running') return;
    const start = context.currentTime;
    const end = start + seconds;

    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, end);
    source.connect(filter).connect(this.createEnvelope(context, start, end, peak)).connect(master);
    source.start(start);
    source.stop(end);
  }

  /** Quick rise, smooth fall. Starting or ending abruptly would be heard as a click. */
  private createEnvelope(context: AudioContext, start: number, end: number, peak: number): GainNode {
    const gain = context.createGain();
    gain.gain.setValueAtTime(SILENCE, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + ATTACK_SECONDS);
    gain.gain.exponentialRampToValueAtTime(SILENCE, end);
    return gain;
  }
}
