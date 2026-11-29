// audio.js — every sound is synthesized with WebAudio, no audio files.
// Short oscillator bursts and filtered noise: a thud for a hit, a
// metallic clink for a block, a whoosh for a swing, a low boom for a KO
// and a bell for the round. Audio starts on the first keypress, as
// browsers require a user gesture before sound may play.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  noise(dur, vol, filterFreq) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
  }

  hit(heavy) {
    this.noise(heavy ? 0.16 : 0.09, heavy ? 0.9 : 0.55, heavy ? 900 : 1400);
    this.tone(heavy ? 160 : 220, 0.12, 'sine', 0.7, 60);
  }

  block() {
    this.tone(1900, 0.07, 'square', 0.16, 1200);
    this.noise(0.05, 0.25, 5000);
  }

  whoosh(freq) {
    this.noise(0.12, 0.22, freq || 800);
  }

  jump() {
    this.tone(300, 0.1, 'sine', 0.18, 520);
  }

  special() {
    this.tone(180, 0.35, 'sawtooth', 0.25, 900);
    this.noise(0.3, 0.3, 2400);
  }

  ko() {
    this.noise(0.6, 0.9, 500);
    this.tone(90, 0.6, 'sine', 0.9, 30);
    this.tone(55, 0.7, 'triangle', 0.6, 28);
  }

  bell() {
    this.tone(880, 0.5, 'sine', 0.4);
    this.tone(1320, 0.4, 'sine', 0.2);
  }

  roundWin() {
    this.tone(523, 0.14, 'triangle', 0.35);
    setTimeout(() => this.tone(659, 0.14, 'triangle', 0.35), 130);
    setTimeout(() => this.tone(784, 0.3, 'triangle', 0.4), 260);
  }
}
