/* Procedural Web Audio API SFX Engine for Halo Firefight WebGL */
(function () {
  class FirefightAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.noiseBuffer = null;
      this.lastLowShieldBeep = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42;
      this.master.connect(this.ctx.destination);

      // Pre-generate 1s white noise buffer
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < sr; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
      }
      return this.muted;
    }

    _noise(duration, filterFreq, q, gainVal, startOffset = 0, type = 'bandpass') {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime + startOffset;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(filterFreq, t);
      filter.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gainVal, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + duration);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(t);
      src.stop(t + duration + 0.01);
    }

    _tone(type, f1, f2, duration, gainVal, startOffset = 0) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime + startOffset;
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(f1, t);
      if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + duration);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gainVal, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + duration);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + duration + 0.01);
    }

    playWeapon(id, volumeScale = 1.0) {
      this.init();
      if (!this.ctx || this.muted) return;
      const v = Math.min(1, Math.max(0.04, volumeScale));
      if (id === 'smg') {
        this._noise(0.055, 2200, 1.2, 0.32 * v);
        this._tone('triangle', 260, 85, 0.05, 0.24 * v);
      } else if (id === 'ar') {
        this._noise(0.095, 1450, 0.9, 0.45 * v);
        this._tone('sawtooth', 190, 55, 0.085, 0.3 * v);
      } else if (id === 'sniper') {
        this._noise(0.32, 950, 0.7, 0.75 * v, 0, 'lowpass');
        this._noise(0.14, 3400, 1.4, 0.45 * v, 0, 'highpass');
        this._tone('sawtooth', 150, 32, 0.28, 0.5 * v);
        this._tone('sine', 1200, 420, 0.09, 0.14 * v, 0.03);
      }
    }

    playHitmarker(isKill) {
      this.init();
      if (!this.ctx || this.muted) return;
      if (isKill) {
        this._tone('triangle', 980, 1480, 0.08, 0.22);
        this._tone('sine', 1480, 1960, 0.09, 0.18, 0.05);
      } else {
        this._tone('triangle', 1300, 820, 0.045, 0.16);
      }
    }

    playShieldHit() {
      this.init();
      this._tone('sawtooth', 520, 240, 0.09, 0.18);
      this._noise(0.06, 2600, 2.0, 0.12);
    }

    playShieldBreak() {
      this.init();
      this._tone('sawtooth', 880, 120, 0.35, 0.34);
      this._noise(0.28, 3200, 1.0, 0.28);
    }

    playLowShieldBeep() {
      this.init();
      const now = performance.now();
      if (now - this.lastLowShieldBeep < 420) return;
      this.lastLowShieldBeep = now;
      this._tone('sine', 880, 880, 0.07, 0.12);
    }

    playShieldRecharge() {
      this.init();
      this._tone('sine', 260, 680, 0.55, 0.14);
      this._tone('triangle', 520, 1040, 0.5, 0.07, 0.05);
    }

    playDroneAlert() {
      this.init();
      this._tone('sawtooth', 620, 1180, 0.18, 0.22, 0);
      this._tone('sawtooth', 1180, 620, 0.18, 0.22, 0.19);
      this._tone('sawtooth', 620, 1260, 0.22, 0.24, 0.38);
    }

    playMelee() {
      this.init();
      this._noise(0.11, 520, 0.8, 0.38, 0, 'lowpass');
      this._tone('triangle', 150, 48, 0.12, 0.36);
    }

    playReload() {
      this.init();
      this._tone('square', 420, 260, 0.05, 0.12, 0);
      this._tone('square', 320, 580, 0.06, 0.14, 0.22);
    }

    playPickup() {
      this.init();
      this._tone('sine', 660, 990, 0.08, 0.18, 0);
      this._tone('sine', 990, 1320, 0.1, 0.16, 0.07);
    }

    playWaveStart() {
      this.init();
      this._tone('sawtooth', 146.8, 146.8, 0.45, 0.18, 0);
      this._tone('sawtooth', 220, 220, 0.55, 0.18, 0.18);
      this._tone('triangle', 293.6, 293.6, 0.7, 0.2, 0.36);
    }

    playWaveClear() {
      this.init();
      this._tone('triangle', 392, 392, 0.22, 0.2, 0);
      this._tone('triangle', 493.9, 493.9, 0.22, 0.2, 0.16);
      this._tone('triangle', 587.3, 587.3, 0.55, 0.24, 0.32);
    }
  }

  window.FirefightAudio = new FirefightAudio();
})();
