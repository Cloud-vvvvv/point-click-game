// Synthesized sounds — WebAudio only, no audio files, no network.
// Every effect is a few oscillators / filtered noise bursts, written
// from scratch for this game.

export function createSound() {
  let ctx = null;
  let muted = false;
  let rainNodes = null;

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
    const c = ac();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol = 0.08, freq = 1200, when = 0) {
    const c = ac();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t0);
  }

  const effects = {
    click: () => tone(660, 0.06, 'triangle', 0.08),
    step: () => { tone(180, 0.08, 'sine', 0.1); noise(0.05, 0.04, 400); },
    pickup: () => { tone(880, 0.09, 'sine', 0.12); tone(1320, 0.12, 'sine', 0.1, 0.07); },
    chime: () => { tone(1046, 0.25, 'sine', 0.1); tone(1568, 0.35, 'sine', 0.08, 0.1); },
    fit: () => { tone(320, 0.08, 'square', 0.06); tone(480, 0.1, 'square', 0.06, 0.08); },
    unlock: () => { tone(520, 0.07, 'square', 0.07); tone(780, 0.07, 'square', 0.07, 0.09); tone(1040, 0.14, 'square', 0.07, 0.18); },
    pour: () => noise(0.5, 0.06, 900),
    error: () => tone(160, 0.16, 'sawtooth', 0.06, 0, 110),
    squawk: () => { tone(1400, 0.09, 'sawtooth', 0.07, 0, 900); tone(1500, 0.09, 'sawtooth', 0.06, 0.11, 1000); },
    purr: () => { tone(90, 0.5, 'sine', 0.12, 0, 70); tone(120, 0.4, 'triangle', 0.05, 0.05, 90); },
    win: () => {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.35, 'sine', 0.11, i * 0.11));
      noise(0.8, 0.03, 3000, 0.2);
    },
    lose: () => { [392, 330, 262].forEach((f, i) => tone(f, 0.4, 'sine', 0.1, i * 0.22)); },
  };

  return {
    play(name) {
      if (effects[name]) effects[name]();
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopRain();
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** Soft looping rain, started on first user gesture. */
    startRain() {
      const c = ac();
      if (!c || muted || rainNodes) return;
      const len = c.sampleRate * 2;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.5;
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 900;
      const g = c.createGain();
      g.gain.value = 0.035;
      src.connect(f).connect(g).connect(c.destination);
      src.start();
      rainNodes = { src, g };
    },
    stopRain() {
      if (rainNodes) {
        try { rainNodes.src.stop(); } catch { /* already stopped */ }
        rainNodes = null;
      }
    },
  };
}
