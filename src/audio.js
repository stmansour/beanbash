// Synthesized Web Audio SFX & upbeat party music engine (zero external audio files)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.paused = false;
    this.musicTimer = null;
    this.musicMode = 'none';
    this.step = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (!this.paused && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setPaused(flag) {
    this.paused = !!flag;
    if (this.paused) {
      this.stopMusic();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.muted && this.musicMode !== 'none') {
        this.startMusic(this.musicMode);
      }
    }
  }

  setMuted(flag) {
    this.muted = !!flag;
    if (this.muted) this.stopMusic();
    else if (!this.paused && this.musicMode !== 'none') this.startMusic(this.musicMode);
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  tone({ freq = 440, endFreq = null, type = 'sine', dur = 0.12, vol = 0.15, delay = 0 } = {}) {
    if (this.muted || this.paused) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  click() {
    this.tone({ freq: 520, endFreq: 780, type: 'triangle', dur: 0.065, vol: 0.14 });
  }

  hover() {
    this.tone({ freq: 640, endFreq: 720, type: 'sine', dur: 0.035, vol: 0.05 });
  }

  startShow() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.tone({ freq: f, type: 'triangle', dur: 0.14, vol: 0.14, delay: i * 0.065 });
    });
  }

  jump() {
    this.tone({ freq: 240, endFreq: 560, type: 'sine', dur: 0.14, vol: 0.14 });
  }

  dive() {
    this.tone({ freq: 440, endFreq: 190, type: 'triangle', dur: 0.15, vol: 0.14 });
  }

  bonk() {
    this.tone({ freq: 180, endFreq: 75, type: 'sawtooth', dur: 0.14, vol: 0.16 });
    this.tone({ freq: 340, endFreq: 520, type: 'sine', dur: 0.09, vol: 0.12, delay: 0.02 });
  }

  bouncePad() {
    this.tone({ freq: 220, endFreq: 880, type: 'sine', dur: 0.22, vol: 0.18 });
    this.tone({ freq: 330, endFreq: 990, type: 'triangle', dur: 0.18, vol: 0.1, delay: 0.03 });
  }

  tilePop() {
    this.tone({ freq: 680, endFreq: 420, type: 'sine', dur: 0.06, vol: 0.07 });
  }

  countdown(go = false) {
    if (go) {
      this.tone({ freq: 523.25, type: 'triangle', dur: 0.32, vol: 0.2 });
      this.tone({ freq: 783.99, type: 'triangle', dur: 0.36, vol: 0.18, delay: 0.04 });
      this.tone({ freq: 1046.5, type: 'sine', dur: 0.4, vol: 0.16, delay: 0.08 });
    } else {
      this.tone({ freq: 440, endFreq: 420, type: 'triangle', dur: 0.14, vol: 0.16 });
    }
  }

  qualify() {
    const seq = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    seq.forEach((f, i) => {
      this.tone({ freq: f, type: 'triangle', dur: 0.18, vol: 0.15, delay: i * 0.07 });
    });
  }

  eliminated() {
    const seq = [392, 349.2, 311.1, 233.1];
    seq.forEach((f, i) => {
      this.tone({ freq: f, type: 'sawtooth', dur: 0.18, vol: 0.1, delay: i * 0.1 });
    });
  }

  victory() {
    const seq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52, 0.64];
    seq.forEach((f, i) => {
      this.tone({ freq: f, type: 'triangle', dur: 0.25, vol: 0.16, delay: times[i] });
    });
  }

  startMusic(mode = 'menu') {
    this.musicMode = mode;
    this.stopMusic();
    if (this.muted || this.paused) return;
    const tempoMs = mode === 'race' ? 165 : 225;
    const menuNotes = [261.6, 329.6, 392.0, 523.3, 392.0, 329.6, 293.7, 392.0];
    const raceNotes = [329.6, 392.0, 440.0, 523.3, 440.0, 523.3, 587.3, 659.3];
    const bassNotes = [130.8, 130.8, 164.8, 164.8, 174.6, 174.6, 196.0, 146.8];
    this.step = 0;

    this.musicTimer = setInterval(() => {
      if (this.muted || this.paused || !this.ctx || this.ctx.state !== 'running') return;
      const list = mode === 'race' ? raceNotes : menuNotes;
      const idx = this.step % list.length;
      if (this.step % 2 === 0) {
        this.tone({ freq: bassNotes[idx], type: 'sine', dur: 0.14, vol: 0.045 });
      }
      if (this.step % 2 === 0 || mode === 'race') {
        this.tone({ freq: list[idx], type: 'triangle', dur: 0.11, vol: 0.036 });
      }
      this.step++;
    }, tempoMs);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const sound = new SoundEngine();
