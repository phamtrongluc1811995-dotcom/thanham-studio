import type { PitchPattern } from '../types/voice';

export const MIN_SPEECH_HZ = 75;
export const MAX_SPEECH_HZ = 450;

/**
 * Detect fundamental frequency (F0) in Hz from a time-domain Float32Array
 * using Normalized Autocorrelation with parabolic interpolation.
 * Constrained to human speech range (75 Hz - 450 Hz).
 * Returns null for silence or unvoiced / noisy frames.
 */
export function detectPitchHz(
  buffer: Float32Array,
  sampleRate: number,
  rmsThreshold = 0.01
): number | null {
  const n = buffer.length;
  if (n < 256 || sampleRate <= 0) return null;

  // Compute RMS to gate silence
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    const v = buffer[i];
    sumSq += v * v;
  }
  const rms = Math.sqrt(sumSq / n);
  if (rms < rmsThreshold) return null;

  const minLag = Math.max(2, Math.floor(sampleRate / MAX_SPEECH_HZ));
  const maxLag = Math.min(Math.floor(n / 2), Math.ceil(sampleRate / MIN_SPEECH_HZ));
  if (maxLag <= minLag) return null;

  // Normalized autocorrelation across lag range
  const corr = new Float32Array(maxLag + 2);
  let bestLag = -1;
  let bestVal = -1;

  for (let lag = minLag; lag <= maxLag; lag++) {
    let dot = 0;
    let normA = 0;
    let normB = 0;
    const limit = n - lag;
    for (let i = 0; i < limit; i++) {
      const a = buffer[i];
      const b = buffer[i + lag];
      dot += a * b;
      normA += a * a;
      normB += b * b;
    }
    const denom = Math.sqrt(normA * normB);
    const val = denom > 1e-9 ? dot / denom : 0;
    corr[lag] = val;

    if (val > bestVal) {
      bestVal = val;
      bestLag = lag;
    }
  }

  // Require strong periodicity to reject breath/hiss/noise
  if (bestLag < minLag || bestVal < 0.72) {
    return null;
  }

  // Prefer the first strong peak (fundamental) over sub-harmonics (octave-down)
  const peakThreshold = bestVal * 0.92;
  let fundamentalLag = bestLag;
  for (let lag = minLag + 1; lag < bestLag; lag++) {
    if (
      corr[lag] >= peakThreshold &&
      corr[lag] >= corr[lag - 1] &&
      corr[lag] >= corr[lag + 1]
    ) {
      fundamentalLag = lag;
      break;
    }
  }

  // Reject high-frequency periodic tones (> MAX_SPEECH_HZ) whose sub-harmonic aliases into speech range
  const halfLag = Math.round(fundamentalLag / 2);
  if (halfLag >= 2 && halfLag < minLag) {
    let dot = 0;
    let normA = 0;
    let normB = 0;
    const limit = n - halfLag;
    for (let i = 0; i < limit; i++) {
      const a = buffer[i];
      const b = buffer[i + halfLag];
      dot += a * b;
      normA += a * a;
      normB += b * b;
    }
    const denom = Math.sqrt(normA * normB);
    const halfCorr = denom > 1e-9 ? dot / denom : 0;
    if (halfCorr >= bestVal * 0.92) {
      return null;
    }
  }

  // Parabolic interpolation around fundamentalLag for sub-sample accuracy
  let refinedLag = fundamentalLag;
  if (fundamentalLag > minLag && fundamentalLag < maxLag) {
    const prev = corr[fundamentalLag - 1];
    const curr = corr[fundamentalLag];
    const next = corr[fundamentalLag + 1];
    const denom = 2 * (prev - 2 * curr + next);
    if (Math.abs(denom) > 1e-9) {
      const delta = (prev - next) / denom;
      if (Math.abs(delta) <= 1) {
        refinedLag = fundamentalLag + delta;
      }
    }
  }

  const hz = sampleRate / refinedLag;
  if (hz < MIN_SPEECH_HZ || hz > MAX_SPEECH_HZ) {
    return null;
  }

  return hz;
}

/**
 * Convert absolute frequency (Hz) to semitones relative to user's basePitchHz.
 */
export function hzToSemitones(currentHz: number, basePitchHz: number): number {
  if (currentHz <= 0 || basePitchHz <= 0) return 0;
  return 12 * Math.log2(currentHz / basePitchHz);
}

/**
 * Median filter (3-5 frames) to suppress sudden octave jumps when rendering pitch curves.
 */
export class PitchMedianFilter {
  private readonly windowSize: number;
  private readonly buffer: number[] = [];

  constructor(windowSize = 5) {
    this.windowSize = Math.max(3, Math.min(7, windowSize));
  }

  push(hz: number | null): number | null {
    if (hz === null) {
      if (this.buffer.length > 0) {
        this.buffer.shift();
      }
      return null;
    }

    this.buffer.push(hz);
    if (this.buffer.length > this.windowSize) {
      this.buffer.shift();
    }

    const sorted = [...this.buffer].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted[mid];
  }

  reset(): void {
    this.buffer.length = 0;
  }
}

/**
 * Target semitone curve generator for pitch_glide exercises.
 * progress is normalized in [0, 1].
 */
export function getTargetSemitones(pattern: PitchPattern, progress: number): number {
  const t = Math.max(0, Math.min(1, progress));

  switch (pattern) {
    case 'hill':
      // Smooth rise from -3 st up to +5 st and back down to -3 st
      return -3 + 8 * Math.sin(Math.PI * t);

    case 'wave':
      // Two expressive wave crests: up -> down -> up -> down
      return 4 * Math.sin(2 * Math.PI * t);

    case 'steps_6_tones': {
      // 6 Vietnamese tones across 6 equal segments:
      // 0: Ngang (0), 1: Huyền (-3), 2: Sắc (+4), 3: Hỏi (-3 -> -1), 4: Ngã (-1 -> +4.5), 5: Nặng (-4.5)
      const seg = Math.min(5, Math.floor(t * 6));
      const local = t * 6 - seg;
      switch (seg) {
        case 0:
          return 0.5;
        case 1:
          return -1.5 - 2 * local;
        case 2:
          return 1 + 3.5 * local;
        case 3:
          return local < 0.6 ? -1.5 - 2.5 * (local / 0.6) : -4 + 2.5 * ((local - 0.6) / 0.4);
        case 4:
          return local < 0.4 ? -1.5 * (local / 0.4) : -1.5 + 6 * ((local - 0.4) / 0.6);
        case 5:
        default:
          return -2.5 - 2.5 * local;
      }
    }
  }
}
