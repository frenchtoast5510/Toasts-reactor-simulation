export interface AlarmVoiceState {
  scramKlaxon: boolean;
  processBuzzer: boolean;
  advisoryChime: boolean;
}

class ReactorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbBus: GainNode | null = null;
  private scramBus: GainNode | null = null;
  private buzzerBus: GainNode | null = null;
  private advisoryBus: GainNode | null = null;
  private humGain: GainNode | null = null;
  private pumpOsc: OscillatorNode | null = null;
  private turbineOsc: OscillatorNode | null = null;
  private turbineWhineGain: GainNode | null = null;
  private hissGain: GainNode | null = null;
  private hissFilter: BiquadFilterNode | null = null;
  private fireGain: GainNode | null = null;
  private fireFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private crackleBuffer: AudioBuffer | null = null;
  private loopNoiseBuffer: AudioBuffer | null = null;
  private blastBuffer: AudioBuffer | null = null;
  private lastScramAt = 0;
  private lastBuzzerAt = 0;
  private lastChimeAt = 0;
  private lastStepperAt = 0;
  private nextCrackleAt = 0;
  private nextGroanAt = 0;
  private unlocked = false;

  private makeSaturationCurve(amount: number): Float32Array<ArrayBuffer> {
    const samples = 256;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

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
      this.initAlarmBuses();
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

    const crackleLen = Math.floor(this.ctx.sampleRate * 0.032);
    const crackleBuf = this.ctx.createBuffer(1, crackleLen, this.ctx.sampleRate);
    const crackleData = crackleBuf.getChannelData(0);
    for (let i = 0; i < crackleLen; i++) {
      const env = Math.exp(-i / (crackleLen * 0.22));
      const spike = i < crackleLen * 0.12 ? 1.8 : 0.85;
      crackleData[i] = (Math.random() * 2 - 1) * env * spike;
    }
    this.crackleBuffer = crackleBuf;

    const loopLen = Math.floor(this.ctx.sampleRate * 2.5);
    const loopBuf = this.ctx.createBuffer(1, loopLen, this.ctx.sampleRate);
    const loopData = loopBuf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < loopLen; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      loopData[i] = (b0 + b1 + b2 + white * 0.14) * 0.55;
    }
    this.loopNoiseBuffer = loopBuf;

    const blastLen = Math.floor(this.ctx.sampleRate * 2.6);
    const blastBuf = this.ctx.createBuffer(1, blastLen, this.ctx.sampleRate);
    const blastData = blastBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < blastLen; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.08 * white) / 1.08;
      const env = Math.exp(-i / (blastLen * 0.36));
      blastData[i] = (lastOut * 3.0 + white * 0.38) * env;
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
    dampB.frequency.value = 1050;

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

  private initAlarmBuses(): void {
    if (!this.ctx || !this.reverbBus) return;

    const scramInput = this.ctx.createGain();
    scramInput.gain.value = 1.0;
    const scramShaper = this.ctx.createWaveShaper();
    scramShaper.curve = this.makeSaturationCurve(14);
    scramShaper.oversample = '2x';
    const scramFilter = this.ctx.createBiquadFilter();
    scramFilter.type = 'lowpass';
    scramFilter.frequency.value = 650;
    scramFilter.Q.value = 2.0;
    scramInput.connect(scramShaper);
    scramShaper.connect(scramFilter);
    scramFilter.connect(this.reverbBus);
    this.scramBus = scramInput;

    const buzzerInput = this.ctx.createGain();
    buzzerInput.gain.value = 1.0;
    const buzzerShaper = this.ctx.createWaveShaper();
    buzzerShaper.curve = this.makeSaturationCurve(10);
    const buzzerFilter = this.ctx.createBiquadFilter();
    buzzerFilter.type = 'lowpass';
    buzzerFilter.frequency.value = 450;
    buzzerFilter.Q.value = 1.5;
    buzzerInput.connect(buzzerShaper);
    buzzerShaper.connect(buzzerFilter);
    buzzerFilter.connect(this.reverbBus);
    this.buzzerBus = buzzerInput;

    const advisoryInput = this.ctx.createGain();
    advisoryInput.gain.value = 1.0;
    advisoryInput.connect(this.reverbBus);
    this.advisoryBus = advisoryInput;
  }

  private initAmbientNodes(): void {
    if (!this.ctx || !this.masterGain || !this.loopNoiseBuffer) return;

    const pumpFilter = this.ctx.createBiquadFilter();
    pumpFilter.type = 'lowpass';
    pumpFilter.frequency.value = 195;

    this.humGain = this.ctx.createGain();
    this.humGain.gain.value = 0;

    this.pumpOsc = this.ctx.createOscillator();
    this.pumpOsc.type = 'triangle';
    this.pumpOsc.frequency.value = 46;

    this.turbineOsc = this.ctx.createOscillator();
    this.turbineOsc.type = 'sine';
    this.turbineOsc.frequency.value = 120;

    this.turbineWhineGain = this.ctx.createGain();
    this.turbineWhineGain.gain.value = 0;

    const whineFilter = this.ctx.createBiquadFilter();
    whineFilter.type = 'bandpass';
    whineFilter.frequency.value = 440;
    whineFilter.Q.value = 1.6;

    this.pumpOsc.connect(pumpFilter);
    pumpFilter.connect(this.humGain);
    this.humGain.connect(this.masterGain);

    this.turbineOsc.connect(whineFilter);
    whineFilter.connect(this.turbineWhineGain);
    this.turbineWhineGain.connect(this.masterGain);

    this.pumpOsc.start();
    this.turbineOsc.start();

    const hissSrc = this.ctx.createBufferSource();
    hissSrc.buffer = this.loopNoiseBuffer;
    hissSrc.loop = true;

    this.hissFilter = this.ctx.createBiquadFilter();
    this.hissFilter.type = 'bandpass';
    this.hissFilter.frequency.value = 1800;
    this.hissFilter.Q.value = 0.75;

    this.hissGain = this.ctx.createGain();
    this.hissGain.gain.value = 0;

    hissSrc.connect(this.hissFilter);
    this.hissFilter.connect(this.hissGain);
    this.hissGain.connect(this.masterGain);
    hissSrc.start();

    const fireSrc = this.ctx.createBufferSource();
    fireSrc.buffer = this.loopNoiseBuffer;
    fireSrc.loop = true;

    this.fireFilter = this.ctx.createBiquadFilter();
    this.fireFilter.type = 'lowpass';
    this.fireFilter.frequency.value = 115;
    this.fireFilter.Q.value = 1.4;

    this.fireGain = this.ctx.createGain();
    this.fireGain.gain.value = 0;

    fireSrc.connect(this.fireFilter);
    this.fireFilter.connect(this.fireGain);
    this.fireGain.connect(this.masterGain);
    fireSrc.start();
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
    loadFraction: number,
    muted: boolean,
    volume: number,
    running: boolean,
    ambientHumMuted = false
  ): void {
    if (
      !this.ctx ||
      !this.humGain ||
      !this.pumpOsc ||
      !this.turbineOsc ||
      !this.turbineWhineGain ||
      !this.unlocked
    ) {
      return;
    }
    this.setMasterOutput(muted, volume);
    const now = this.ctx.currentTime;

    const pumpF = Math.max(0, Math.min(1, pumpSpeedFraction));
    const turbF = Math.max(0, Math.min(1.5, turbineRpmFraction));
    const loadF = Math.max(0, Math.min(2.5, loadFraction));

    if (
      muted ||
      ambientHumMuted ||
      !running ||
      volume <= 0.001 ||
      (pumpF < 0.004 && turbF < 0.004)
    ) {
      this.humGain.gain.setTargetAtTime(0, now, 0.09);
      this.turbineWhineGain.gain.setTargetAtTime(0, now, 0.09);
      return;
    }

    this.pumpOsc.frequency.setTargetAtTime(36 + pumpF * 42, now, 0.14);
    this.humGain.gain.setTargetAtTime(pumpF * 0.034, now, 0.14);

    this.turbineOsc.frequency.setTargetAtTime(110 + turbF * 280 + loadF * 45, now, 0.14);
    this.turbineWhineGain.gain.setTargetAtTime(
      turbF > 0.02 ? 0.008 + turbF * 0.016 + loadF * 0.008 : 0,
      now,
      0.14
    );
  }

  public updateSteamAndSprayHiss(
    sprayIntensity: number,
    steamBlowIntensity: number,
    muted: boolean,
    volume: number,
    running: boolean,
    ambientHumMuted = false
  ): void {
    if (!this.ctx || !this.hissGain || !this.hissFilter || !this.unlocked) return;
    const now = this.ctx.currentTime;

    const blow = Math.max(0, Math.min(1, steamBlowIntensity));
    const spray = ambientHumMuted ? 0 : Math.max(0, Math.min(1, sprayIntensity));
    const total = Math.max(0, Math.min(1, spray * 0.25 + blow));

    if (muted || !running || volume <= 0.001 || total <= 0.01) {
      this.hissGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    const sweepFreq = blow > 0.05 ? 1800 - blow * 1000 : 1950;
    this.hissFilter.frequency.setTargetAtTime(sweepFreq, now, 0.1);
    this.hissGain.gain.setTargetAtTime(
      (ambientHumMuted && blow <= 0.05 ? 0 : 0.015) + blow * 0.23 + spray * 0.03,
      now,
      0.09
    );
  }

  public updatePostAccidentFire(
    active: boolean,
    muted: boolean,
    volume: number
  ): void {
    if (!this.ctx || !this.fireGain || !this.fireFilter || !this.unlocked) return;
    const now = this.ctx.currentTime;

    if (!active || muted || volume <= 0.001) {
      this.fireGain.gain.setTargetAtTime(0, now, 0.15);
      return;
    }

    const rumbleMod = 75 + Math.sin(now * 1.9) * 28 + Math.sin(now * 4.3) * 14;
    this.fireFilter.frequency.setTargetAtTime(rumbleMod, now, 0.18);
    this.fireGain.gain.setTargetAtTime(0.22, now, 0.45);

    const nowMs = performance.now();
    if (nowMs >= this.nextCrackleAt) {
      const poissonGap = 40 + Math.random() * 180;
      this.nextCrackleAt = nowMs + poissonGap;

      if (this.crackleBuffer && this.reverbBus) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.crackleBuffer;

        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 900 + Math.random() * 1500;
        bp.Q.value = 2.6;

        const g = this.ctx.createGain();
        const peak = 0.11 + Math.random() * 0.16;
        const duration = 0.008 + Math.random() * 0.017;
        g.gain.setValueAtTime(peak, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + duration);

        src.connect(bp);
        bp.connect(g);
        g.connect(this.reverbBus);
        src.start(now);
        src.stop(now + duration + 0.01);
      }
    }

    if (nowMs >= this.nextGroanAt) {
      this.nextGroanAt = nowMs + 2400 + Math.random() * 2600;
      if (this.reverbBus) {
        const groanOsc = this.ctx.createOscillator();
        const groanFilter = this.ctx.createBiquadFilter();
        const groanGain = this.ctx.createGain();

        const startHz = 70 + Math.random() * 35;
        const endHz = startHz + 24 + Math.random() * 32;
        const dur = 0.9 + Math.random() * 0.7;

        groanOsc.type = 'sawtooth';
        groanOsc.frequency.setValueAtTime(startHz, now);
        groanOsc.frequency.linearRampToValueAtTime(endHz, now + dur * 0.55);
        groanOsc.frequency.linearRampToValueAtTime(startHz * 0.88, now + dur);

        groanFilter.type = 'bandpass';
        groanFilter.frequency.setValueAtTime(125, now);
        groanFilter.Q.value = 5.2;

        groanGain.gain.setValueAtTime(0.001, now);
        groanGain.gain.linearRampToValueAtTime(0.075, now + 0.22);
        groanGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        groanOsc.connect(groanFilter);
        groanFilter.connect(groanGain);
        groanGain.connect(this.reverbBus);
        groanOsc.start(now);
        groanOsc.stop(now + dur + 0.05);
      }
    }
  }

  public updateAlarmVoices(
    voices: AlarmVoiceState,
    muted: boolean,
    volume: number
  ): void {
    if (muted || volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.setMasterOutput(muted, volume);

    const nowMs = performance.now();

    if (voices.scramKlaxon && nowMs - this.lastScramAt >= 1100) {
      this.lastScramAt = nowMs;
      this.triggerScramKlaxon(ctx);
    }

    if (
      voices.processBuzzer &&
      nowMs - this.lastBuzzerAt >= 1650 &&
      (!voices.scramKlaxon || nowMs - this.lastScramAt >= 380)
    ) {
      this.lastBuzzerAt = nowMs;
      this.triggerProcessBuzzer(ctx);
    }

    if (
      voices.advisoryChime &&
      nowMs - this.lastChimeAt >= 2300 &&
      (!voices.scramKlaxon || nowMs - this.lastScramAt >= 700)
    ) {
      this.lastChimeAt = nowMs;
      this.triggerAdvisoryChime(ctx);
    }
  }

  private triggerScramKlaxon(ctx: AudioContext): void {
    if (!this.scramBus) return;
    const now = ctx.currentTime;

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const voiceGain = ctx.createGain();

    oscA.type = 'sawtooth';
    oscB.type = 'triangle';

    oscA.frequency.setValueAtTime(160, now);
    oscA.frequency.linearRampToValueAtTime(320, now + 0.65);
    oscA.frequency.exponentialRampToValueAtTime(140, now + 0.88);

    oscB.frequency.setValueAtTime(163, now);
    oscB.frequency.linearRampToValueAtTime(324, now + 0.65);
    oscB.frequency.exponentialRampToValueAtTime(142, now + 0.88);

    voiceGain.gain.setValueAtTime(0.001, now);
    voiceGain.gain.linearRampToValueAtTime(0.16, now + 0.045);
    voiceGain.gain.setValueAtTime(0.16, now + 0.62);
    voiceGain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);

    oscA.connect(voiceGain);
    oscB.connect(voiceGain);
    voiceGain.connect(this.scramBus);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + 0.94);
    oscB.stop(now + 0.94);

    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(115, now + 0.66);
    thudOsc.frequency.exponentialRampToValueAtTime(42, now + 0.82);
    thudGain.gain.setValueAtTime(0.12, now + 0.66);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.84);
    thudOsc.connect(thudGain);
    thudGain.connect(this.scramBus);
    thudOsc.start(now + 0.66);
    thudOsc.stop(now + 0.86);
  }

  private triggerProcessBuzzer(ctx: AudioContext): void {
    if (!this.buzzerBus) return;
    const now = ctx.currentTime;

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const voiceGain = ctx.createGain();

    oscA.type = 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(110, now);
    oscB.frequency.setValueAtTime(220, now);

    voiceGain.gain.setValueAtTime(0.001, now);
    voiceGain.gain.linearRampToValueAtTime(0.12, now + 0.03);
    voiceGain.gain.setValueAtTime(0.12, now + 0.36);
    voiceGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

    oscA.connect(voiceGain);
    oscB.connect(voiceGain);
    voiceGain.connect(this.buzzerBus);
    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + 0.54);
    oscB.stop(now + 0.54);
  }

  private triggerAdvisoryChime(ctx: AudioContext): void {
    if (!this.advisoryBus) return;
    const now = ctx.currentTime;

    [
      { freq: 440, start: 0, dur: 0.22 },
      { freq: 370, start: 0.2, dur: 0.3 },
    ].forEach((tone) => {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const g = ctx.createGain();

      oscA.type = 'triangle';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(tone.freq, now + tone.start);
      oscB.frequency.setValueAtTime(tone.freq * 1.004, now + tone.start);

      g.gain.setValueAtTime(0.001, now + tone.start);
      g.gain.linearRampToValueAtTime(0.07, now + tone.start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + tone.start + tone.dur);

      oscA.connect(g);
      oscB.connect(g);
      g.connect(this.advisoryBus!);
      oscA.start(now + tone.start);
      oscB.start(now + tone.start);
      oscA.stop(now + tone.start + tone.dur + 0.02);
      oscB.stop(now + tone.start + tone.dur + 0.02);
    });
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

  public playTutorialStepChime(muted: boolean, volume: number): void {
    if (muted || volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.reverbBus) return;
    this.setMasterOutput(muted, volume);

    const now = ctx.currentTime;
    [
      { freq: 659.25, start: 0, dur: 0.16 },
      { freq: 880.0, start: 0.11, dur: 0.28 },
    ].forEach((note) => {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const g = ctx.createGain();
      oscA.type = 'sine';
      oscB.type = 'triangle';
      oscA.frequency.setValueAtTime(note.freq, now + note.start);
      oscB.frequency.setValueAtTime(note.freq * 2, now + note.start);

      g.gain.setValueAtTime(0.001, now + note.start);
      g.gain.linearRampToValueAtTime(0.095, now + note.start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + note.start + note.dur);

      oscA.connect(g);
      oscB.connect(g);
      g.connect(this.reverbBus!);
      oscA.start(now + note.start);
      oscB.start(now + note.start);
      oscA.stop(now + note.start + note.dur + 0.02);
      oscB.stop(now + note.start + note.dur + 0.02);
    });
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
      gain.gain.setValueAtTime(0.3, now);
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
    thudGain.gain.setValueAtTime(0.2, now);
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

  public playExplosionBoom(muted: boolean, volume: number): void {
    if (muted || volume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.reverbBus) return;
    this.setMasterOutput(muted, volume);

    const now = ctx.currentTime;

    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(90, now);
    subOsc.frequency.exponentialRampToValueAtTime(35, now + 1.8);
    subGain.gain.setValueAtTime(0.72, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
    subOsc.connect(subGain);
    subGain.connect(this.reverbBus);
    subOsc.start(now);
    subOsc.stop(now + 2.05);

    if (this.blastBuffer) {
      const blastSrc = ctx.createBufferSource();
      blastSrc.buffer = this.blastBuffer;
      const blastFilter = ctx.createBiquadFilter();
      blastFilter.type = 'lowpass';
      blastFilter.frequency.setValueAtTime(2100, now);
      blastFilter.frequency.exponentialRampToValueAtTime(160, now + 2.3);
      const blastGain = ctx.createGain();
      blastGain.gain.setValueAtTime(0.78, now);
      blastGain.gain.exponentialRampToValueAtTime(0.001, now + 2.45);
      blastSrc.connect(blastFilter);
      blastFilter.connect(blastGain);
      blastGain.connect(this.reverbBus);
      blastSrc.start(now);
      blastSrc.stop(now + 2.5);
    }

    [185, 290, 420].forEach((freq) => {
      const clang = ctx.createOscillator();
      const clangGain = ctx.createGain();
      clang.type = 'sawtooth';
      clang.frequency.setValueAtTime(freq, now);
      clang.frequency.exponentialRampToValueAtTime(freq * 0.48, now + 0.95);
      clangGain.gain.setValueAtTime(0.085, now);
      clangGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
      clang.connect(clangGain);
      clangGain.connect(this.reverbBus!);
      clang.start(now);
      clang.stop(now + 1.05);
    });
  }
}

export const alarmAudio = new ReactorAudioEngine();
