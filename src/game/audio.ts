import type { ArenaBiomeId } from './rogueliteEngine';
import type { DamageType, ConsumableId, StatusEffectId, WeaponClass } from './types';

export type BattleMood = 'calm' | 'combat' | 'enraged' | 'silent';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private drones: OscillatorNode[] = [];
  private phaseTwo = false;
  private ambientStarted = false;
  private moodTimer: number | null = null;
  private ambientLevel = 0;
  private currentMood: BattleMood = 'silent';
  private currentBiome: ArenaBiomeId = 'bamboo_mist';
  private stepIdx = 0;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlockAndStartAmbient() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.ambientStarted) return;
    this.ambientStarted = true;

    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.value = 0;
    this.ambientGain.connect(this.masterGain);

    const freqs = [73.42, 110.0, 164.81, 196.0];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 1.1;
    filter.connect(this.ambientGain);
    this.ambientFilter = filter;

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.value = f;

      lfo.frequency.value = 0.1 + idx * 0.035;
      lfoGain.gain.value = idx >= 2 ? 0.9 : 0.3;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = idx === 0 ? 0.32 : 0.14;
      osc.connect(voiceGain);
      voiceGain.connect(filter);

      this.drones.push(osc);
      osc.start();
      lfo.start();
    });
    this.setBiomeAmbient(this.currentBiome,this.phaseTwo);
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.72, this.ctx.currentTime, 0.04);
    }
  }

  private pluckGuzhengNote(freq: number, volume: number, duration: number) {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || this.muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + duration);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.03);
    osc2.stop(now + duration + 0.03);
  }

  private strikeTaiko(volume: number) {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || this.muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(108, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.24);
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public setBiomeAmbient(biome: ArenaBiomeId, phase2Enrage = false) {
    this.currentBiome = biome;
    this.phaseTwo = phase2Enrage;
    if (!this.ctx || !this.ambientFilter || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const cfg: Record<ArenaBiomeId, { freq: number; gain: number }> = {
      bamboo_mist: { freq: 440, gain: 0.06 },
      amber_shrine: { freq: 340, gain: 0.07 },
      crimson_pavilion: { freq: 290, gain: 0.08 },
      silver_moon: { freq: phase2Enrage ? 560 : 490, gain: phase2Enrage ? 0.092 : 0.068 },
    };
    const c = cfg[biome];
    const chords = {
      bamboo_mist: [73.42,110,164.81,196],
      amber_shrine: [65.41,98,130.81,164.81],
      crimson_pavilion: [55,82.41,110,116.54],
      silver_moon: [82.41,123.47,164.81,246.94],
    };
    this.drones.forEach((osc,i)=>osc.frequency.setTargetAtTime(
      chords[biome][i]*(phase2Enrage && i===0 ? .5 : 1),now,.28));
    this.ambientFilter.frequency.setTargetAtTime(c.freq, now, 0.35);
    this.ambientLevel = this.currentMood === 'silent' ? 0 : c.gain;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setTargetAtTime(this.ambientLevel, now, 0.35);
  }

  public setBattleMood(mood: BattleMood) {
    if (this.currentMood === mood) return;
    this.currentMood = mood;
    this.setBiomeAmbient(this.currentBiome,this.phaseTwo);

    if (this.moodTimer !== null) {
      window.clearInterval(this.moodTimer);
      this.moodTimer = null;
    }
    if (mood === 'silent') return;

    const biomeScales: Record<ArenaBiomeId, number[]> = {
      bamboo_mist: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33],
      amber_shrine: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
      crimson_pavilion: [293.66, 349.23, 392.0, 415.3, 440.0, 523.25],
      silver_moon: [329.63, 392.0, 440.0, 493.88, 587.33, 659.25],
    };
    const intervalMs = mood === 'enraged' ? 235 : mood === 'combat' ? 375 : 660;

    this.moodTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const step = this.stepIdx++;
      const scale = biomeScales[this.currentBiome];
      if (mood === 'calm') {
        if (step % 2 === 0) {
          this.pluckGuzhengNote(scale[(step * 3) % scale.length], 0.038, 0.78);
        }
      } else if (mood === 'combat') {
        this.pluckGuzhengNote(scale[step % scale.length], 0.048, 0.44);
        if (step % 4 === 0) this.strikeTaiko(this.currentBiome === 'crimson_pavilion' ? 0.11 : 0.082);
        if (this.currentBiome === 'silver_moon' && step % 8 === 4) {
          this.pluckGuzhengNote(scale[scale.length - 1] * 2, 0.02, 0.9);
        }
      } else {
        const note = scale[(step + (step % 3)) % scale.length] * (step % 4 === 0 ? 1 : 1.5);
        this.pluckGuzhengNote(Math.min(980, note), 0.06, 0.34);
        if (step % 2 === 0) this.strikeTaiko(step % 4 === 0 ? 0.15 : 0.095);
      }
    }, intervalMs);
  }

  public playUiClick() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.055);
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playTurnChime(isEnemy = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = isEnemy ? [220, 196] : [440, 523.25, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      g.gain.setValueAtTime(0.001, now + i * 0.045);
      g.gain.linearRampToValueAtTime(0.1, now + i * 0.045 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.34);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.36);
    });
  }

  public playStatusProc(statusId: StatusEffectId) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    if (statusId === 'burn') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.18);
    } else if (statusId === 'poison') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.22);
    } else if (statusId === 'bleed') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.22);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(784, now);
      osc.frequency.exponentialRampToValueAtTime(392, now + 0.35);
    }

    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playTelegraphPing() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.11);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playSlash(isCrit = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;

    const bufferSize = ctx.sampleRate * 0.18;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isCrit ? 2400 : 1500, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.16);
    filter.Q.value = 1.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(isCrit ? 0.32 : 0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);

    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isCrit ? 165 : 120, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.18);
    subG.gain.setValueAtTime(isCrit ? 0.32 : 0.2, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    sub.connect(subG);
    subG.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.22);
  }

  public playElement(type: DamageType) {
    if (this.muted) return;
    if (type === 'thunder') return this.playThunderStrike();
    if (type === 'fire') return this.playStatusProc('burn');
    if (type === 'poison') return this.playStatusProc('poison');
    if (type === 'bleed') return this.playStatusProc('bleed');
    if (type === 'frost') return this.playStatusProc('freeze');
    if (type === 'qi') {
      this.pluckGuzhengNote(587.33,.08,.48);
      this.pluckGuzhengNote(880,.045,.62);
    }
  }

  public playWeaponAttack(weaponClass: WeaponClass, isCrit = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const mix = this.ambientGain?.gain;
    if (mix && this.currentMood !== 'silent') {
      const t = ctx.currentTime;
      mix.cancelScheduledValues(t);
      mix.setTargetAtTime(.024,t,.015);
      mix.setTargetAtTime(this.ambientLevel,t+.13,.18);
    }
    if (weaponClass === 'dao') {
      // Heavy broad-saber cleave + low punch
      this.playSlash(isCrit);
      this.strikeTaiko(isCrit ? 0.24 : 0.15);
      return;
    }
    const now = ctx.currentTime;
    if (weaponClass === 'qiang') {
      // Sharp whistling spear thrust
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isCrit ? 1900 : 1450, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
      g.gain.setValueAtTime(isCrit ? 0.22 : 0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.18);
      this.playSlash(isCrit);
      return;
    }
    // Jian — crisp metallic ring
    this.playSlash(isCrit);
    const ring = ctx.createOscillator();
    const rg = ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(isCrit ? 2200 : 1760, now);
    ring.frequency.exponentialRampToValueAtTime(1174, now + 0.16);
    rg.gain.setValueAtTime(isCrit ? 0.12 : 0.075, now);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    ring.connect(rg);
    rg.connect(this.masterGain);
    ring.start(now);
    ring.stop(now + 0.2);
  }

  public playConsumableUse(id: ConsumableId) {
    if (id === 'thunder_bead') {
      this.playThunderStrike();
      return;
    }
    if (id === 'stagger_bell') {
      this.playBreakShatter();
      this.strikeTaiko(0.22);
      return;
    }
    if (id === 'venom_vial') {
      this.playStatusProc('poison');
      return;
    }
    if (id === 'smoke_talisman') {
      this.playDodgeSuccess();
      return;
    }
    if (id === 'blood_lotus_elixir') {
      this.playCounterattack();
      return;
    }
    this.playHeal();
  }

  public playThunderStrike() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    this.strikeTaiko(0.32);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.28);
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playParrySuccess(isPerfect = true) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const freqs = isPerfect ? [1174.66, 1760.0, 2349.32, 3520.0] : [880, 1318.5];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.99, now + 0.42);
      g.gain.setValueAtTime(0.18 / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.48);
    });
  }

  public playDodgeSuccess() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.14);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playCounterattack() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const chord = [146.83, 220.0, 293.66, 440.0, 587.33];
    chord.forEach((f) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2800, now);
      filter.frequency.exponentialRampToValueAtTime(480, now + 0.6);

      g.gain.setValueAtTime(0.085, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.72);
    });
  }

  public playBreakShatter() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    [587.33, 880, 1174.66, 1760].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.03);
      osc.frequency.exponentialRampToValueAtTime(f * 0.6, now + 0.42);
      g.gain.setValueAtTime(0.14, now + i * 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + i * 0.03);
      osc.stop(now + 0.46);
    });
  }

  public playHeal() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    [392.0, 440.0, 523.25, 659.25].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      g.gain.setValueAtTime(0.11, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.38);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.4);
    });
  }

  public playEnemyHit() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playBossPhase2Roar() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.72);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.72);
    subG.gain.setValueAtTime(0.3, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    sub.connect(filter);
    filter.connect(subG);
    subG.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.8);
    this.strikeTaiko(0.28);
  }
}

export const soundEngine = new SoundEngine();
