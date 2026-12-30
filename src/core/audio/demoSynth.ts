import { getTargetSemitones } from './pitchDetector';
import type { PitchPattern } from '../types/voice';

let activeCtx: AudioContext | null = null;
let stopTimer: number | null = null;

export function stopDemoAudio(): void {
  if (stopTimer !== null) {
    window.clearTimeout(stopTimer);
    stopTimer = null;
  }
  if (activeCtx) {
    const ctx = activeCtx;
    activeCtx = null;
    ctx.close().catch(() => undefined);
  }
}

function createAudioCtx(): AudioContext | null {
  stopDemoAudio();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  const ctx = new AudioCtx();
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }
  activeCtx = ctx;
  return ctx;
}

/**
 * Play a synthesized steady "Sssss..." hiss demo (high-pass/band-pass filtered noise)
 * so users hear what an even breath stream sounds like.
 */
export function playHissDemo(durationSec = 4, onEnded?: () => void): void {
  const ctx = createAudioCtx();
  if (!ctx) {
    onEnded?.();
    return;
  }

  const sampleCount = Math.floor(ctx.sampleRate * durationSec);
  const noiseBuffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 6000;
  filter.Q.value = 1.8;

  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.25);
  gain.gain.setValueAtTime(0.18, now + durationSec - 0.35);
  gain.gain.linearRampToValueAtTime(0.001, now + durationSec);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(now);
  source.stop(now + durationSec);

  stopTimer = window.setTimeout(() => {
    stopDemoAudio();
    onEnded?.();
  }, durationSec * 1000 + 80);
}

/**
 * Play a warm humming "Mmmm..." steady tone at user's comfortable basePitchHz.
 */
export function playHumDemo(basePitchHz = 150, durationSec = 3.5, onEnded?: () => void): void {
  const ctx = createAudioCtx();
  if (!ctx) {
    onEnded?.();
    return;
  }

  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = Math.max(95, Math.min(280, basePitchHz));

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 500;

  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.22, now + 0.25);
  gain.gain.setValueAtTime(0.22, now + durationSec - 0.3);
  gain.gain.linearRampToValueAtTime(0.001, now + durationSec);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec);

  stopTimer = window.setTimeout(() => {
    stopDemoAudio();
    onEnded?.();
  }, durationSec * 1000 + 80);
}

/**
 * Play a smooth pitch glide tone matching the target semitone curve (hill / wave / 6 tones).
 */
export function playPitchGlideDemo(
  pattern: PitchPattern,
  basePitchHz = 150,
  durationSec = 4.5,
  onEnded?: () => void
): void {
  const ctx = createAudioCtx();
  if (!ctx) {
    onEnded?.();
    return;
  }

  const safeBase = Math.max(95, Math.min(260, basePitchHz));
  const osc = ctx.createOscillator();
  osc.type = 'triangle';

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 750;

  const gain = ctx.createGain();
  const now = ctx.currentTime;
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const st = getTargetSemitones(pattern, t);
    const hz = safeBase * Math.pow(2, st / 12);
    osc.frequency.setValueAtTime(hz, now + t * durationSec);
  }

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.2, now + 0.2);
  gain.gain.setValueAtTime(0.2, now + durationSec - 0.25);
  gain.gain.linearRampToValueAtTime(0.001, now + durationSec);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec);

  stopTimer = window.setTimeout(() => {
    stopDemoAudio();
    onEnded?.();
  }, durationSec * 1000 + 80);
}
