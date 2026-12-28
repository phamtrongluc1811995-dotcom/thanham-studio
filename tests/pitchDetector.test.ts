import { describe, expect, it } from 'vitest';
import {
  detectPitchHz,
  getTargetSemitones,
  hzToSemitones,
  PitchMedianFilter,
} from '../src/core/audio/pitchDetector';

function createSineWave(freqHz: number, sampleRate: number, length = 2048, amplitude = 0.5): Float32Array {
  const buf = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    buf[i] = amplitude * Math.sin((2 * Math.PI * freqHz * i) / sampleRate);
  }
  return buf;
}

describe('pitchDetector', () => {
  const sampleRate = 44100;

  it('detects a 120 Hz male-range sine wave accurately', () => {
    const wave = createSineWave(120, sampleRate);
    const detected = detectPitchHz(wave, sampleRate);
    expect(detected).not.toBeNull();
    expect(Math.abs((detected as number) - 120)).toBeLessThan(1.5);
  });

  it('detects a 220 Hz female-range sine wave accurately', () => {
    const wave = createSineWave(220, sampleRate);
    const detected = detectPitchHz(wave, sampleRate);
    expect(detected).not.toBeNull();
    expect(Math.abs((detected as number) - 220)).toBeLessThan(1.5);
  });

  it('returns null for silence', () => {
    const silence = new Float32Array(2048);
    expect(detectPitchHz(silence, sampleRate)).toBeNull();
  });

  it('returns null for frequencies outside human speech bounds (75-450 Hz)', () => {
    const tooHigh = createSineWave(800, sampleRate);
    expect(detectPitchHz(tooHigh, sampleRate)).toBeNull();
  });

  it('converts Hz to semitones accurately', () => {
    expect(hzToSemitones(220, 110)).toBeCloseTo(12, 5);
    expect(hzToSemitones(110, 220)).toBeCloseTo(-12, 5);
    expect(hzToSemitones(150, 150)).toBeCloseTo(0, 5);
  });

  it('smooths sudden octave jumps using PitchMedianFilter', () => {
    const filter = new PitchMedianFilter(5);
    filter.push(150);
    filter.push(152);
    filter.push(300); // glitch octave jump
    filter.push(149);
    const smoothed = filter.push(151);
    expect(smoothed).toBe(151);
  });

  it('generates valid target curves for hill, wave, and steps_6_tones', () => {
    expect(getTargetSemitones('hill', 0)).toBeCloseTo(-3, 2);
    expect(getTargetSemitones('hill', 0.5)).toBeCloseTo(5, 2);
    expect(getTargetSemitones('wave', 0.25)).toBeCloseTo(4, 2);
    expect(getTargetSemitones('wave', 0.75)).toBeCloseTo(-4, 2);
    expect(typeof getTargetSemitones('steps_6_tones', 0.5)).toBe('number');
  });
});
