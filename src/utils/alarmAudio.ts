class ReactorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbBus: GainNode | null = null;
  private humGain: GainNode | null = null;
  private pumpOsc: OscillatorNode | null = null;
  private turbineOsc: OscillatorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private blastBuffer: AudioBuffer | null = null;
  private lastAlarmAt = 0;
  private lastStepperAt = 0;
  private unlocked = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.65;
      this.masterGain.connect(this.ctx.destination);
      this.buildBuffers();
      this.initReverbBus();
      this.initAmbientNodes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private buildBuffers(): void {
    if (!this.ctx) return;
    const clickLen = Math.floor(this.ctx.sampleRate * 0.08);
    const clickBuf = this.ctx.createBuffer(1, clickLen, this.ctx.sampleRate);
    const clickData = clickBuf.getChannelData(0);
    for (let i = 0; i < clickLen; i++) {
      clickData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (clickLen * 0.25));
    }
    this.noiseBuffer = clickBuf;

    const blastLen = Math.floor(this.ctx.sampleRate * 2.2);
    const blastBuf = this.ctx.createBuffer(1, blastLen, this.ctx.sampleRate);
    const blastData = blastBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < blastLen; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.08 * white) / 1.08;
      const env = Math.exp(-i / (blastLen * 0.34));
      blastData[i] = (lastOut * 2.8 + white * 0.35) * env;
    }
    this.blastBuffer = blastBuf;
  }

  private initReverbBus(): void {
    if (!this.ctx || !this.masterGain) return;
    const input = this.ctx.createGain();
    input.gain.value = 1.0;

    const delayA = this.ctx.createDelay(0.5);
    delayA.delayTime.value = 0.085;
    const delayB = this.ctx.createDelay(0.5);
    delayB.delayTime.value = 0.165;

    const dampA = this.ctx.createBiquadFilter();
    dampA.type = 'lowpass';
    dampA.frequency.value = 1400;

    const dampB = this.ctx.createBiquadFilter();
    dampB.type = 'lowpass';
    dampB.frequency.value = 1100;

    const fbA = this.ctx.createGain();
    fbA.gain.value = 0.28;

    const fbB = this.ctx.createGain();
    fbB.gain.value = 0.24;

    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.34;

    input.connect(this.masterGain);
    input.connect(delayA);
    input.connect(delayB);

    delayA.connect(dampA);
    dampA.connect(fbA);
    fbA.connect(delayB);
    dampA.connect(wetGain);

    delayB.connect(dampB);
    dampB.connect(fbB);
    fbB.connect(delayA);
    dampB.connect(wetGain);

    wetGain.connect(this.masterGain);
    this.reverbBus = input;
  }

  private initAmbientNodes(): void {
    if (!this.ctx || !this.masterGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 190;

    this.humGain = this.ctx.createGain();
    this.humGain.gain.value = 0;

    this.pumpOsc = this.ctx.createOscillator();
    this.pumpOsc.type = 'triangle';
    this.pumpOsc.frequency.value = 46;

    this.turbineOsc = this.ctx.createOscillator();
    this.turbineOsc.type = 'sine';
    this.turbineOsc.frequency.value = 72;

    const turbineSubGain = this.ctx.createGain();
    turbineSubGain.gain.value = 0.45;

    this.pumpOsc.connect(filter);
    this.turbineOsc.connect(turbineSubGain);
    turbineSubGain.connect(filter);
    filter.connect(this.humGain);
    this.humGain.connect(this.masterGain);

    this.pumpOsc.start();
    this.turbineOsc.start();
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && !this.unlocked) {
      this.unlocked = true;
    }
  }

  public setMasterOutput(muted: boolean, volume: number): void {
    if (!this.ctx || !this.masterGain) return;
    const target = muted ? 0 : Math.max(0, Math.min(1, volume));
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
  }

  public updateAmbientHum(
    turbineRpmFraction: number,
    pumpSpeedFraction: number,
    muted: boolean,
    volume: number,
    running: boolean
  ): void {
    if (!this.ctx || !this.humGain || !this.pumpOsc || !this.turbineOsc || !this.unlocked) {
      return;
    }
    this.setMasterOutput(muted, volume);
    const now = this.ctx.currentTime;

    const pumpF = Math.max(0, Math.min(1, pumpSpeedFraction));
    const turbF = Math.max(0, Math.min(1.1, turbineRpmFraction));

    if (muted || !running || volume <= 0.001 || (pumpF < 0.004 && turbF < 0.004)) {
      this.humGain.gain.setTargetAtTime(0, now, 0.09);
      return;
    }

    this.pumpOsc.frequency.setTargetAtTime(38 + pumpF * 38, now, 0.14);
    this.turbineOsc.frequency.setTargetAtTime(52 + turbF * 102, now, 0.14);

    const level = pumpF * 0.026 + turbF * 0.03;
    this.humGain.gain.setTargetAtTime(level, now, 0.14);
  }

  public playRelayClick(muted: boolean, volume: number): void {
    if (muted || volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.setMasterOutput(muted, volume);

    const now = ctx.currentTime;
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1650;
      bp.Q.value = 4.0;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.04);
    }

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.022);
    oscGain.gain.setValueAtTime(0.045, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  public playBreakerThud(muted: boolean, volume: number): void {
    if (muted || volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.reverbBus) return;
    this.setMasterOutput(muted, volume);

    const now = ctx.currentTime;
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 620;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      src.connect(lp);
      lp.connect(gain);
      gain.connect(this.reverbBus);
      src.start(now);
      src.stop(now + 0.08);
    }

    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(135, now);
    thudOsc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    thudGain.gain.setValueAtTime(0.18, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thudOsc.connect(thudGain);
    thudGain.connect(this.reverbBus);
    thudOsc.start(now);
    thudOsc.stop(now + 0.12);
  }

  public playRodStepperTick(direction: 'in' | 'out', muted: boolean, volume: number): void {
    if (muted || volume <= 0.001) return;
    const nowMs = performance.now();
    if (nowMs - this.lastStepperAt < 48) return;
    this.lastStepperAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.setMasterOutput(muted, volume);

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    const baseFreq = direction === 'out' ? 245 : 190;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, now + 0.042);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.042, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 510;
    filter.Q.value = 2.4;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playAlarmPulse(level: 'amber' | 'red', muted: boolean, volume: number): void {
    if (muted || volume <= 0.001) return;
    const nowMs = performance.now();
    const minInterval = level === 'red' ? 1150 : 2200;
    if (nowMs - this.lastAlarmAt < minInterval) return;
    this.lastAlarmAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.reverbBus) return;
    this.setMasterOutput(muted, volume);

    const now = ctx.currentTime;

    if (level === 'red') {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      oscA.type = 'sawtooth';
      oscB.type = 'square';

      oscA.frequency.setValueAtTime(480, now);
      oscA.frequency.linearRampToValueAtTime(840, now + 0.28);
      oscA.frequency.linearRampToValueAtTime(460, now + 0.62);

      oscB.frequency.setValueAtTime(486, now);
      oscB.frequency.linearRampToValueAtTime(848, now + 0.28);
      oscB.frequency.linearRampToValueAtTime(466, now + 0.62);

      filter.type = 'lowpass';
      filter.Q.value = 2.2;
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.linearRampToValueAtTime(2400, now + 0.26);
      filter.frequency.linearRampToValueAtTime(850, now + 0.64);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.095, now + 0.04);
      gain.gain.setValueAtTime(0.095, now + 0.5);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

      const subGain = ctx.createGain();
      subGain.gain.value = 0.55;

      oscA.connect(filter);
      oscB.connect(subGain);
      subGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.reverbBus);

      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + 0.7);
      oscB.stop(now + 0.7);
    } else {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.exponentialRampToValueAtTime(750, now + 0.45);
      filter.connect(this.reverbBus);

      [0, 0.2].forEach((offset, idx) => {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const g = ctx.createGain();
        const freq = idx === 0 ? 640 : 510;

        osc1.type = 'triangle';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(freq, now + offset);
        osc2.frequency.setValueAtTime(freq * 1.006, now + offset);

        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(0.075, now + offset + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.17);

        osc1.connect(g);
        osc2.connect(g);
        g.connect(filter);
        osc1.start(now + offset);
        osc2.start(now + offset);
        osc1.stop(now + offset + 0.18);
        osc2.stop(now + offset + 0.18);
      });
    }
  }

  public playExplosionBoom(muted: boolean, volume: number): void {
    if (muted || volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.reverbBus) return;
    this.setMasterOutput(muted, volume);

    const now = ctx.currentTime;

    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(118, now);
    subOsc.frequency.exponentialRampToValueAtTime(24, now + 1.6);
    subGain.gain.setValueAtTime(0.55, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.75);
    subOsc.connect(subGain);
    subGain.connect(this.reverbBus);
    subOsc.start(now);
    subOsc.stop(now + 1.8);

    if (this.blastBuffer) {
      const blastSrc = ctx.createBufferSource();
      blastSrc.buffer = this.blastBuffer;
      const blastFilter = ctx.createBiquadFilter();
      blastFilter.type = 'lowpass';
      blastFilter.frequency.setValueAtTime(1900, now);
      blastFilter.frequency.exponentialRampToValueAtTime(180, now + 1.9);
      const blastGain = ctx.createGain();
      blastGain.gain.setValueAtTime(0.65, now);
      blastGain.gain.exponentialRampToValueAtTime(0.001, now + 2.1);
      blastSrc.connect(blastFilter);
      blastFilter.connect(blastGain);
      blastGain.connect(this.reverbBus);
      blastSrc.start(now);
      blastSrc.stop(now + 2.15);
    }

    [225, 368, 514].forEach((freq) => {
      const clang = ctx.createOscillator();
      const clangGain = ctx.createGain();
      clang.type = 'square';
      clang.frequency.setValueAtTime(freq, now);
      clang.frequency.exponentialRampToValueAtTime(freq * 0.58, now + 0.85);
      clangGain.gain.setValueAtTime(0.08, now);
      clangGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      clang.connect(clangGain);
      clangGain.connect(this.reverbBus!);
      clang.start(now);
      clang.stop(now + 0.95);
    });
  }
}

export const alarmAudio = new ReactorAudioEngine();
