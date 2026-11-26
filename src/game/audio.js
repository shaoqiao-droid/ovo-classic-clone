export class AudioKit {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);

      const length = Math.floor(this.ctx.sampleRate * 0.8);
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.5, this.ctx.currentTime, 0.02);
    }
  }

  now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  tone({ freq = 440, to = null, dur = 0.14, type = 'sine', vol = 0.16, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.now() + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise({ dur = 0.2, vol = 0.1, freq = 1200, q = 0.8, type = 'bandpass', delay = 0 }) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t0 = this.now() + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t0);
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  jump() {
    this.tone({ freq: 300, to: 520, dur: 0.13, type: 'triangle', vol: 0.16 });
    this.noise({ dur: 0.08, vol: 0.035, freq: 2400 });
  }

  wall() {
    this.tone({ freq: 250, to: 460, dur: 0.12, type: 'square', vol: 0.07 });
    this.noise({ dur: 0.09, vol: 0.05, freq: 1600 });
  }

  land() {
    this.tone({ freq: 110, to: 55, dur: 0.12, type: 'sine', vol: 0.12 });
    this.noise({ dur: 0.1, vol: 0.045, freq: 500, type: 'lowpass' });
  }

  slide() {
    this.noise({ dur: 0.28, vol: 0.08, freq: 900, q: 0.6 });
    this.tone({ freq: 160, to: 90, dur: 0.18, type: 'sine', vol: 0.05 });
  }

  shard() {
    this.tone({ freq: 880, to: 1320, dur: 0.16, type: 'sine', vol: 0.1 });
    this.tone({ freq: 1320, dur: 0.22, type: 'triangle', vol: 0.05, delay: 0.03 });
  }

  death() {
    this.tone({ freq: 260, to: 60, dur: 0.42, type: 'sawtooth', vol: 0.1 });
    this.noise({ dur: 0.3, vol: 0.1, freq: 700, q: 0.4, type: 'lowpass' });
  }

  finish() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.tone({ freq, dur: 0.32, type: 'triangle', vol: 0.11, delay: i * 0.085 });
      this.tone({ freq: freq * 2, dur: 0.2, type: 'sine', vol: 0.03, delay: i * 0.085 });
    });
    this.noise({ dur: 0.5, vol: 0.035, freq: 3200 });
  }

  ui() {
    this.tone({ freq: 720, to: 900, dur: 0.05, type: 'sine', vol: 0.05 });
  }

  countdown(high = false) {
    this.tone({ freq: high ? 880 : 520, dur: 0.08, type: 'triangle', vol: 0.08 });
  }
}
