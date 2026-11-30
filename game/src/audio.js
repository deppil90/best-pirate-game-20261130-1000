// audio.js — every sound is synthesised with WebAudio: no audio files, no
// network. Cannon booms are filtered noise, splashes are softer noise, coins
// are two bright sine pings, and the sea hums quietly underneath.
export function makeAudio() {
  return { ctx: null, muted: false, master: null, started: false };
}

export function ensureAudio(audio) {
  if (audio.started) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.35;
    audio.master.connect(audio.ctx.destination);
    audio.started = true;
  } catch {
    audio.ctx = null;
  }
}

function noiseBuffer(ctx, seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function playNoise(audio, seconds, filterFreq, peak) {
  if (!audio.ctx || audio.muted) return;
  const ctx = audio.ctx;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, seconds);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(peak, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  source.start();
  source.stop(ctx.currentTime + seconds);
}

function playTone(audio, freq, seconds, peak, type) {
  if (!audio.ctx || audio.muted) return;
  const ctx = audio.ctx;
  const osc = ctx.createOscillator();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(peak, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

export function soundCannon(audio) {
  playNoise(audio, 0.5, 320, 0.9);
  playTone(audio, 55, 0.4, 0.5, 'sine');
}

export function soundSplash(audio) {
  playNoise(audio, 0.35, 900, 0.35);
}

export function soundCoin(audio) {
  playTone(audio, 1320, 0.12, 0.3, 'sine');
  setTimeout(() => playTone(audio, 1760, 0.2, 0.25, 'sine'), 70);
}

export function soundHit(audio) {
  playNoise(audio, 0.25, 500, 0.6);
  playTone(audio, 110, 0.25, 0.4, 'triangle');
}

export function soundClick(audio) {
  playTone(audio, 660, 0.06, 0.2, 'square');
}

export function soundVictory(audio) {
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(audio, freq, 0.35, 0.3, 'triangle'), i * 130);
  });
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
