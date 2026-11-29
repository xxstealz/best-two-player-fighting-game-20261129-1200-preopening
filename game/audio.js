// audio.js — synthesized sounds, no audio files. WebAudio only, created on
// the first user gesture. One file, one job: every sound the game makes.

export function makeAudio() {
  return { ctx: null, muted: false, enabled: true };
}

function ac(a) {
  if (!a.ctx) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      a.ctx = new Ctx();
    } catch {
      a.enabled = false;
      return null;
    }
  }
  if (a.ctx.state === 'suspended') a.ctx.resume().catch(() => {});
  return a.ctx;
}

function tone(a, freq, dur, type, vol, slideTo) {
  if (!a.enabled || a.muted) return;
  const c = ac(a);
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur);
}

function noise(a, dur, vol, filterFreq) {
  if (!a.enabled || a.muted) return;
  const c = ac(a);
  if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = filterFreq || 1200;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  src.connect(f);
  f.connect(g);
  g.connect(c.destination);
  src.start();
}

export const sfx = {
  hit(a, heavy) {
    noise(a, 0.12, heavy ? 0.5 : 0.3, heavy ? 900 : 1600);
    tone(a, heavy ? 90 : 140, 0.12, 'triangle', 0.35, 50);
  },
  block(a) {
    tone(a, 1200, 0.06, 'square', 0.12, 900);
    noise(a, 0.05, 0.15, 4000);
  },
  jump(a) {
    noise(a, 0.18, 0.12, 600);
  },
  ko(a) {
    tone(a, 70, 0.6, 'sine', 0.5, 30);
    noise(a, 0.5, 0.4, 500);
  },
  bell(a) {
    tone(a, 880, 0.5, 'sine', 0.25);
    tone(a, 1320, 0.4, 'sine', 0.15);
  },
  fanfare(a) {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => tone(a, f, 0.35, 'triangle', 0.25), i * 120);
    });
  },
  special(a) {
    noise(a, 0.3, 0.3, 2500);
    tone(a, 220, 0.3, 'sawtooth', 0.2, 880);
  },
  select(a) {
    tone(a, 660, 0.08, 'sine', 0.2, 990);
  },
};

// Play a sound for a logged event name (engine log entries).
export function playEvent(a, ev) {
  if (!ev) return;
  if (ev.startsWith('hit:')) sfx.hit(a, ev.includes('Heavy') || ev.includes('Ember'));
  else if (ev === 'block') sfx.block(a);
  else if (ev === 'jump') sfx.jump(a);
  else if (ev.startsWith('ko:')) sfx.ko(a);
  else if (ev === 'attack:special') sfx.special(a);
}
