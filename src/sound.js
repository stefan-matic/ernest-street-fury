'use strict';
// Effects are synthesized in Web Audio. The two music tracks are looped audio files.
class Sound {
  constructor() {
    this.songs = {};
    this.track = '';
  }
  music(name, restart) {
    this.track = name;
    if (restart && this.songs[name]) this.songs[name].currentTime = 0;
    this.tune();
  }
  tune() {
    if (!this.live || typeof Audio === 'undefined') return;
    for (const name of ['menu', 'gameplay']) {
      const song = (this.songs[name] ||= Object.assign(new Audio('assets/' + name + '.mp3'), {
        loop: true,
        volume: 0.5,
      }));
      if (name === this.track && !this.muted && !this.away) song.play().catch(() => {});
      else song.pause();
    }
  }
  unlock() {
    if (!this.live) {
      this.live = true;
      this.tune();
    }
    const Engine = window.AudioContext || window.webkitAudioContext;
    if (!Engine) return;
    if (!this.ctx) {
      try {
        this.ctx = new Engine();
      } catch {
        // Some embedded browsers disallow audio. Leave the game playable.
        return;
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.48;
      this.master.connect(this.ctx.destination);
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.7, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }
  tone(f, end, len, vol, wave = 'sine', delay = 0) {
    const c = this.ctx,
      t = c.currentTime + delay;
    let source, output;
    if (wave === 'noise') {
      source = c.createBufferSource();
      source.buffer = this.noise;
      output = c.createBiquadFilter();
      output.type = 'lowpass';
      source.connect(output);
    } else {
      source = output = c.createOscillator();
      source.type = wave;
    }
    output.frequency.setValueAtTime(f, t);
    output.frequency.exponentialRampToValueAtTime(end, t + len);
    const amp = c.createGain();
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + len);
    source.start(t);
    source.stop(t + len + 0.01);
    output.connect(amp);
    amp.connect(this.master);
  }
  play(name) {
    if (!this.ctx || this.muted) return;
    const note = (...args) => this.tone(...args);
    switch (name) {
      case 'jump':
        note(194, 550, 0.18, 0.14, 'triangle');
        break;
      case 'whoosh':
        note(1350, 230, 0.135, 0.27, 'noise');
        break;
      case 'swing':
        note(3200, 340, 0.23, 0.35, 'noise');
        break;
      case 'smash':
      case 'boom':
      case 'hurt':
      case 'hit':
        note(200, 34, name === 'hit' ? 0.18 : 0.35, 0.84);
        note(name === 'hurt' ? 900 : 3400, 118, 0.25, 0.69, 'noise');
        if (name === 'smash' || name === 'boom') note(92, 30, 0.35, 0.38, 'triangle', 0.047);
        break;
      case 'fury':
        note(82, 740, 0.35, 0.25, 'sawtooth');
        note(3800, 130, 0.58, 0.5, 'noise', 0.12);
        break;
      case 'power':
        note(110, 880, 0.4, 0.3, 'sawtooth');
        [392, 494, 587, 784].forEach((n, i) => note(n, n, 0.2, 0.2, 'square', 0.1 + i * 0.07));
        break;
      case 'rev':
        note(48, 190, 0.7, 0.34, 'sawtooth');
        note(900, 2600, 0.7, 0.22, 'noise');
        break;
      case 'engine':
        note(92, 74, 0.13, 0.13, 'sawtooth');
        break;
      case 'warning':
        note(280, 138, 0.32, 0.2, 'square');
        break;
      case 'select':
        note(625, 882, 0.09, 0.21, 'triangle');
        break;
      case 'lost':
        [330, 294, 261, 164].forEach((n, i) => note(n, n * 0.9, 0.5, 0.22, 'triangle', i * 0.18));
        break;
      case 'start':
      case 'wave':
        note(122, 36, 0.48, 0.6);
        break;
      case 'clear':
      case 'charged':
      case 'pickup':
        (name === 'clear'
          ? [330, 494, 659, 830, 988]
          : name === 'charged'
            ? [494, 659, 988]
            : [660, 990]
        ).forEach((n, i) => note(n, n, 0.24, 0.22, 'triangle', i * 0.09));
        break;
    }
  }
  mute(value) {
    this.muted = value;
    this.tune();
    if (this.master) this.master.gain.setTargetAtTime(value ? 0 : 0.48, this.ctx.currentTime, 0.01);
  }
}
