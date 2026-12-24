// All sound is synthesised in code: a wandering folk melody over soft
// pads, and small effects for bells, swords, coins and water.

let ctx = null;
let master = null;
let musicTimer = null;
let step = 0;

export function startAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  scheduleMusic();
}

function tone(freq, { type = "sine", dur = 0.4, gain = 0.12, when = 0, slide = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.18, gain = 0.08, freq = 900, when = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// A slow pentatonic wander: D major-ish, never quite repeating.
const MELODY = [293.7, 370, 440, 554.4, 440, 370, 329.6, 370, 293.7, 246.9, 293.7, 370,
  440, 493.9, 587.3, 493.9, 440, 370, 329.6, 293.7, 220, 246.9, 293.7, 0];
const BASS = [146.8, 110, 123.5, 98];

function scheduleMusic() {
  if (!ctx || musicTimer) return;
  const tick = () => {
    if (!ctx) return;
    const note = MELODY[step % MELODY.length];
    if (note) {
      tone(note, { type: "triangle", dur: 1.5, gain: 0.055 });
      tone(note * 2, { type: "sine", dur: 0.9, gain: 0.014 });
    }
    if (step % 6 === 0) tone(BASS[(step / 6) % BASS.length | 0], { type: "sine", dur: 3.4, gain: 0.05 });
    if (step % 12 === 6) tone(587.3, { type: "sine", dur: 2.2, gain: 0.018 });
    step++;
    musicTimer = setTimeout(tick, 640);
  };
  tick();
}

export const sfx = {
  swing() { noiseBurst({ dur: 0.14, gain: 0.06, freq: 1600 }); },
  hit() { noiseBurst({ dur: 0.12, gain: 0.1, freq: 420 }); tone(140, { type: "square", dur: 0.12, gain: 0.05, slide: -60 }); },
  hurt() { tone(220, { type: "sawtooth", dur: 0.22, gain: 0.07, slide: -110 }); },
  coin() { tone(1318, { dur: 0.12, gain: 0.06 }); tone(1760, { dur: 0.22, gain: 0.05, when: 0.07 }); },
  pickup() { tone(880, { type: "triangle", dur: 0.16, gain: 0.07 }); tone(1174, { type: "triangle", dur: 0.24, gain: 0.06, when: 0.08 }); },
  chest() { [523, 659, 784, 1046].forEach((f, i) => tone(f, { type: "triangle", dur: 0.35, gain: 0.07, when: i * 0.09 })); },
  bell() {
    // A waybell: struck bronze, long decay, a fifth above humming along.
    tone(392, { dur: 3.6, gain: 0.16 });
    tone(587.3, { dur: 2.8, gain: 0.07 });
    tone(784, { dur: 2.0, gain: 0.05 });
    tone(1174.7, { dur: 1.2, gain: 0.025 });
  },
  splash() { noiseBurst({ dur: 0.3, gain: 0.05, freq: 700 }); },
  neigh() { tone(660, { type: "sawtooth", dur: 0.4, gain: 0.035, slide: -260 }); },
  levelup() { [440, 554, 659, 880].forEach((f, i) => tone(f, { type: "triangle", dur: 0.4, gain: 0.07, when: i * 0.1 })); },
  talk() { tone(740, { type: "triangle", dur: 0.09, gain: 0.035 }); },
  quest() { [659, 880, 1108].forEach((f, i) => tone(f, { type: "triangle", dur: 0.45, gain: 0.07, when: i * 0.11 })); },
  fanfare() {
    [392, 523, 659, 784, 659, 784, 1046].forEach((f, i) =>
      tone(f, { type: "triangle", dur: 0.7, gain: 0.09, when: i * 0.16 }));
    [196, 261.6, 329.6, 392].forEach((f, i) =>
      tone(f, { type: "sine", dur: 1.6, gain: 0.06, when: i * 0.32 }));
  },
};
