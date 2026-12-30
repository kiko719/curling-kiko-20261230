// Sound, all synthesised with WebAudio: no audio files, nothing to load.
// A low granite rumble while a stone slides, a brighter hiss while the penguin
// sweeps, and a wooden clack when stones meet. Created lazily on the first
// user gesture so browsers never block it.
let ctx = null;
let rumbleGain = null;
let hissGain = null;

function ensure() {
  if (ctx) return true;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return false;
  }
  const seconds = 2;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.04 * white) / 1.04; // brown-ish noise for granite on ice
    data[i] = last * 3.2;
  }
  const mkLoop = (type, freq, q) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    return gain;
  };
  rumbleGain = mkLoop('lowpass', 320, 0.6);
  hissGain = mkLoop('bandpass', 2600, 0.8);
  return true;
}

export function audioUnlock() {
  if (ensure() && ctx.state === 'suspended') ctx.resume();
}

/** Slide levels each frame: rumble follows stone speed, hiss follows sweeping. */
export function audioSlide(speed, sweeping) {
  if (!ctx) return;
  const t = ctx.currentTime;
  rumbleGain.gain.setTargetAtTime(Math.min(0.22, speed / 2400), t, 0.08);
  hissGain.gain.setTargetAtTime(sweeping ? 0.05 : 0, t, 0.05);
}

export function audioClack(strength = 1) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(620 + strength * 260, t);
  osc.frequency.exponentialRampToValueAtTime(180, t + 0.09);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(Math.min(0.3, 0.1 + strength * 0.16), t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.14);
}

export function audioChime(good) {
  if (!ctx) return;
  const t = ctx.currentTime;
  [good ? 659 : 392, good ? 880 : 330].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t + i * 0.14);
    gain.gain.exponentialRampToValueAtTime(0.16, t + i * 0.14 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 0.42);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t + i * 0.14);
    osc.stop(t + i * 0.14 + 0.45);
  });
}
