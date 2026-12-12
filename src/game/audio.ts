import type { GameAudioEvent } from './types';

export const M1887_AUDIO_PATH = '/assets/aistudio/m1887_shot_32ef6c10.mp3';
export const KILL_AUDIO_PATH = '/assets/aistudio/free_fire_k_l_02edddf9.mp3';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private m1887Buffer: AudioBuffer | null = null;
  private m1887RawBytes: ArrayBuffer | null = null;
  private m1887Decoding = false;
  private killBuffer: AudioBuffer | null = null;
  private killRawBytes: ArrayBuffer | null = null;
  private killDecoding = false;
  private muted = false;

  // Dedicated snore bus so gunshots abruptly stop snoring when the sleeper wakes up!
  private snoreMasterGain: GainNode | null = null;

  // Dynamic continuous mosquito buzz nodes
  private buzzOsc: OscillatorNode | null = null;
  private buzzLfo: OscillatorNode | null = null;
  private buzzPulseLfo: OscillatorNode | null = null;
  private buzzGain: GainNode | null = null;
  private buzzFilter: BiquadFilterNode | null = null;
  private buzzRunning = false;

  constructor() {
    this.prefetchAudioClips();
  }

  private prefetchAudioClips(): void {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    void fetch(M1887_AUDIO_PATH)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((bytes) => {
        if (!bytes) return;
        this.m1887RawBytes = bytes;
        this.tryDecodeAudioClips();
      })
      .catch(() => {
        // Ignore prefetch error; procedural fallback remains active
      });

    void fetch(KILL_AUDIO_PATH)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((bytes) => {
        if (!bytes) return;
        this.killRawBytes = bytes;
        this.tryDecodeAudioClips();
      })
      .catch(() => {
        // Ignore prefetch error; procedural fallback remains active
      });
  }

  private tryDecodeAudioClips(): void {
    if (!this.ctx) return;
    if (this.m1887RawBytes && !this.m1887Buffer && !this.m1887Decoding) {
      this.m1887Decoding = true;
      const copy = this.m1887RawBytes.slice(0);
      void this.ctx
        .decodeAudioData(copy)
        .then((decoded) => {
          this.m1887Buffer = decoded;
        })
        .catch(() => {
          // Keep procedural fallback if browser rejects decode
        })
        .finally(() => {
          this.m1887Decoding = false;
        });
    }

    if (this.killRawBytes && !this.killBuffer && !this.killDecoding) {
      this.killDecoding = true;
      const copy = this.killRawBytes.slice(0);
      void this.ctx
        .decodeAudioData(copy)
        .then((decoded) => {
          this.killBuffer = decoded;
        })
        .catch(() => {
          // Keep procedural fallback if browser rejects decode
        })
        .finally(() => {
          this.killDecoding = false;
        });
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted && this.ctx) {
      if (this.buzzGain) {
        this.buzzGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
      }
      if (this.snoreMasterGain) {
        this.snoreMasterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
      }
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      this.snoreMasterGain = this.ctx.createGain();
      this.snoreMasterGain.gain.value = 1;
      this.snoreMasterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.tryDecodeAudioClips();
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.5;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public updateMosquitoBuzz(active: boolean, closestDistToEar: number): void {
    if (!this.ctx || this.ctx.state !== 'running') return;

    if (!active || this.muted) {
      if (this.buzzGain) {
        this.buzzGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      }
      return;
    }

    if (!this.buzzRunning) {
      this.startBuzzLoop();
    }

    if (!this.buzzGain || !this.buzzOsc || !this.buzzFilter) return;
    const now = this.ctx.currentTime;
    // Closer to ear => louder and slightly sharper "Paaa-paaa-paaa..."
    const normalized = Math.max(0, Math.min(1, 1 - (closestDistToEar - 40) / 420));
    const targetGain = 0.025 + normalized * 0.14;
    const targetFreq = 420 + normalized * 145;

    this.buzzGain.gain.setTargetAtTime(targetGain, now, 0.06);
    this.buzzOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
    this.buzzFilter.frequency.setTargetAtTime(900 + normalized * 800, now, 0.06);
  }

  private startBuzzLoop(): void {
    if (!this.ctx || this.buzzRunning) return;
    this.buzzRunning = true;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 450;

    // Vibrato pitch LFO
    const pitchLfo = this.ctx.createOscillator();
    pitchLfo.type = 'sine';
    pitchLfo.frequency.value = 18;
    const pitchLfoGain = this.ctx.createGain();
    pitchLfoGain.gain.value = 26;
    pitchLfo.connect(pitchLfoGain);
    pitchLfoGain.connect(osc.frequency);

    // "Paaa-paaa-paaa" amplitude wobble
    const pulseLfo = this.ctx.createOscillator();
    pulseLfo.type = 'sine';
    pulseLfo.frequency.value = 5.2;
    const pulseGain = this.ctx.createGain();
    pulseGain.gain.value = 0.45;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = 3.2;

    const masterGain = this.ctx.createGain();
    masterGain.gain.value = 0;

    const modAmp = this.ctx.createGain();
    modAmp.gain.value = 0.65;
    pulseLfo.connect(pulseGain);
    pulseGain.connect(modAmp.gain);

    osc.connect(filter);
    filter.connect(modAmp);
    modAmp.connect(masterGain);
    masterGain.connect(this.ctx.destination);

    osc.start();
    pitchLfo.start();
    pulseLfo.start();

    this.buzzOsc = osc;
    this.buzzLfo = pitchLfo;
    this.buzzPulseLfo = pulseLfo;
    this.buzzFilter = filter;
    this.buzzGain = masterGain;
  }

  public processEvents(events: GameAudioEvent[]): void {
    if (events.length === 0) return;
    if (this.muted || !this.ctx || this.ctx.state !== 'running') {
      events.length = 0;
      return;
    }

    for (const ev of events) {
      switch (ev.type) {
        case 'snore_inhale':
          this.playSnoreInhale();
          break;
        case 'snore_exhale':
          this.playSnoreExhale();
          break;
        case 'shotgun':
          this.stopSnoreImmediately();
          this.playShotgun(ev.player);
          break;
        case 'shotgun_reload':
          this.playShotgunReload();
          break;
        case 'splat':
          this.playSplat(ev.combo, ev.isBoss);
          break;
        case 'armor_clang':
          this.playArmorClang();
          break;
        case 'bite':
          this.stopSnoreImmediately();
          this.playBite();
          break;
        case 'level_up':
          this.playFanfare(false);
          break;
        case 'victory':
          this.playFanfare(true);
          break;
        case 'gameover':
          this.stopSnoreImmediately();
          this.playGameOver();
          break;
      }
    }
    events.length = 0;
  }

  private stopSnoreImmediately(): void {
    if (!this.ctx || !this.snoreMasterGain) return;
    const now = this.ctx.currentTime;
    this.snoreMasterGain.gain.cancelScheduledValues(now);
    this.snoreMasterGain.gain.setValueAtTime(0, now);
  }

  private playSnoreInhale(): void {
    if (!this.ctx || !this.snoreMasterGain) return;
    const now = this.ctx.currentTime;
    this.snoreMasterGain.gain.cancelScheduledValues(now);
    this.snoreMasterGain.gain.setValueAtTime(1, now);

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(66, now + 0.72);

    // Guttural snore rattle LFO
    const rattle = this.ctx.createOscillator();
    rattle.type = 'sine';
    rattle.frequency.value = 24;
    const rattleGain = this.ctx.createGain();
    rattleGain.gain.value = 18;
    rattle.connect(rattleGain);
    rattleGain.connect(osc.frequency);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.14);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.76);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.snoreMasterGain);

    osc.start(now);
    rattle.start(now);
    osc.stop(now + 0.78);
    rattle.stop(now + 0.78);
  }

  private playSnoreExhale(): void {
    if (!this.ctx || !this.noiseBuffer || !this.snoreMasterGain) return;
    const now = this.ctx.currentTime;
    this.snoreMasterGain.gain.cancelScheduledValues(now);
    this.snoreMasterGain.gain.setValueAtTime(1, now);

    // Breathy "phooo..." air noise
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.55);
    filter.Q.value = 2.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.snoreMasterGain);

    src.start(now);
    src.stop(now + 0.65);

    // Goofy comic snore bubble whistle rise
    const whistle = this.ctx.createOscillator();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(210, now + 0.08);
    whistle.frequency.exponentialRampToValueAtTime(330, now + 0.45);
    const wGain = this.ctx.createGain();
    wGain.gain.setValueAtTime(0.001, now + 0.08);
    wGain.gain.linearRampToValueAtTime(0.025, now + 0.22);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    whistle.connect(wGain);
    wGain.connect(this.snoreMasterGain);
    whistle.start(now + 0.08);
    whistle.stop(now + 0.52);
  }

  private playShotgun(player: 1 | 2): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const pitchMod = player === 1 ? 1 : 1.04;

    if (this.m1887Buffer) {
      // Play the exact M1887 blast from the uploaded MP3 (skipping the initial 0.73s silence)
      const src = this.ctx.createBufferSource();
      src.buffer = this.m1887Buffer;
      src.playbackRate.value = pitchMod;

      const blastDur = Math.min(0.86, Math.max(0.2, this.m1887Buffer.duration - 0.73));
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(1.65, now);
      gain.gain.setValueAtTime(1.55, now + Math.max(0.05, blastDur - 0.12));
      gain.gain.exponentialRampToValueAtTime(0.001, now + blastDur);

      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now, 0.73, blastDur);
      return;
    }

    // Procedural fallback while MP3 buffer decodes
    const punch = this.ctx.createOscillator();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(120 * pitchMod, now);
    punch.frequency.exponentialRampToValueAtTime(30, now + 0.22);
    const punchGain = this.ctx.createGain();
    punchGain.gain.setValueAtTime(0.55, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    punch.connect(punchGain);
    punchGain.connect(this.ctx.destination);
    punch.start(now);
    punch.stop(now + 0.27);

    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const crackFilter = this.ctx.createBiquadFilter();
    crackFilter.type = 'bandpass';
    crackFilter.frequency.setValueAtTime(2400, now);
    crackFilter.frequency.exponentialRampToValueAtTime(620, now + 0.12);
    crackFilter.Q.value = 1.1;
    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(0.42, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    crack.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(this.ctx.destination);
    crack.start(now);
    crack.stop(now + 0.15);
  }

  private playShotgunReload(): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Layer the reload click from the uploaded MP3 (2.82s..end) with crisp lever-spin "CHIK-CHAK!"
    if (this.m1887Buffer && this.m1887Buffer.duration > 2.86) {
      const reloadSrc = this.ctx.createBufferSource();
      reloadSrc.buffer = this.m1887Buffer;
      const reloadDur = Math.min(0.52, this.m1887Buffer.duration - 2.82);
      const reloadGain = this.ctx.createGain();
      reloadGain.gain.setValueAtTime(3.2, now);
      reloadGain.gain.exponentialRampToValueAtTime(0.01, now + reloadDur);
      reloadSrc.connect(reloadGain);
      reloadGain.connect(this.ctx.destination);
      reloadSrc.start(now, 2.82, reloadDur);
    }

    this.playSpinWhoosh(now);
    this.playMetallicClick(now, 1950);
    this.playMetallicClick(now + 0.1, 2680);
  }

  private playSpinWhoosh(time: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, time);
    filter.frequency.exponentialRampToValueAtTime(2200, time + 0.12);
    filter.Q.value = 3.2;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.08, time + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(time);
    src.stop(time + 0.15);
  }

  private playMetallicClick(time: number, freq: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, time);
    filter.Q.value = 6.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.19, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.055);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(time);
    src.stop(time + 0.06);

    const ping = this.ctx.createOscillator();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(freq * 0.9, time);
    const pGain = this.ctx.createGain();
    pGain.gain.setValueAtTime(0.09, time);
    pGain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    ping.connect(pGain);
    pGain.connect(this.ctx.destination);
    ping.start(time);
    ping.stop(time + 0.05);
  }

  private playSplat(combo: number, isBoss: boolean): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (this.killBuffer) {
      // Play uploaded Free Fire kill sound immediately after shot impact (skipping 0.77s leading silence)
      const startAt = now + 0.04;
      const offset = 0.77;
      const dur = Math.min(0.9, Math.max(0.2, this.killBuffer.duration - offset));
      const src = this.ctx.createBufferSource();
      src.buffer = this.killBuffer;
      src.playbackRate.value = isBoss ? 0.96 : 1 + Math.min(4, Math.max(0, combo - 1)) * 0.025;

      const gain = this.ctx.createGain();
      const peakGain = isBoss ? 2.1 : 1.75;
      gain.gain.setValueAtTime(peakGain, startAt);
      gain.gain.setValueAtTime(peakGain * 0.9, startAt + Math.max(0.05, dur - 0.14));
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + dur);

      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(startAt, offset, dur);
      return;
    }

    // Procedural fallback while kill MP3 decodes
    const baseNote = Math.min(880, 360 + combo * 42);
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseNote, now + 0.03);
    osc.frequency.exponentialRampToValueAtTime(baseNote * (isBoss ? 1.8 : 1.35), now + 0.15);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now + 0.03);
    osc.stop(now + 0.2);
  }

  private playArmorClang(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1120, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.12);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  private playBite(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.24);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  private playFanfare(isVictory: boolean): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = isVictory ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const t = now + idx * 0.09;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  private playGameOver(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [349.23, 311.13, 277.18, 220];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const t = now + idx * 0.16;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 0.92, t + 0.14);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 720;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public dispose(): void {
    try {
      this.buzzOsc?.stop();
      this.buzzLfo?.stop();
      this.buzzPulseLfo?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.ctx = null;
    this.snoreMasterGain = null;
    this.buzzRunning = false;
  }
}
