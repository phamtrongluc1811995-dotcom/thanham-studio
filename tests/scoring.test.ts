import { describe, expect, it } from 'vitest';
import {
  computeDynamicRangeDb,
  computePitchRangeSemitones,
  scoreBreathingSession,
  scorePitchGlide,
  scoreReadingKaraoke,
  scoreSustainedSound,
} from '../src/features/practice/scoring';

describe('scoring', () => {
  it('scores breathing_timer within 0..100 bounds', () => {
    const full = scoreBreathingSession({ completedCycles: 8, targetCycles: 8, durationSec: 96 });
    expect(full.score).toBe(100);
    expect(full.actionableTip.length).toBeGreaterThan(10);

    const partial = scoreBreathingSession({ completedCycles: 4, targetCycles: 8, durationSec: 48 });
    expect(partial.score).toBe(50);

    const zero = scoreBreathingSession({ completedCycles: 0, targetCycles: 8, durationSec: 0 });
    expect(zero.score).toBe(0);
  });

  it('scores sustained_sound according to 60% duration + 40% stability formula', () => {
    const perfect = scoreSustainedSound({
      actualDurationSec: 20,
      targetDurationSec: 15,
      stabilityPct: 100,
    });
    expect(perfect.score).toBe(100);

    const shortBreath = scoreSustainedSound({
      actualDurationSec: 5,
      targetDurationSec: 15,
      stabilityPct: 80,
    });
    expect(shortBreath.score).toBeGreaterThanOrEqual(0);
    expect(shortBreath.score).toBeLessThanOrEqual(100);
    expect(shortBreath.actionableTip).toContain('Hơi hơi ngắn');

    const unstable = scoreSustainedSound({
      actualDurationSec: 15,
      targetDurationSec: 15,
      stabilityPct: 50,
    });
    expect(unstable.score).toBe(80); // 60 + 20
    expect(unstable.actionableTip).toContain('dao động');
  });

  it('scores pitch_glide within 0..100 and flags monotone range', () => {
    const great = scorePitchGlide({
      matchedFrames: 90,
      totalVoicedFrames: 100,
      pitchRangeSemitones: 6.5,
      durationSec: 25,
      avgPitchHz: 185,
    });
    expect(great.score).toBe(90);
    expect(great.pitchMatchPct).toBe(90);

    const monotone = scorePitchGlide({
      matchedFrames: 30,
      totalVoicedFrames: 100,
      pitchRangeSemitones: 1.5,
      durationSec: 20,
    });
    expect(monotone.score).toBe(30);
    expect(monotone.actionableTip).toContain('monotone');

    const empty = scorePitchGlide({
      matchedFrames: 0,
      totalVoicedFrames: 0,
      pitchRangeSemitones: 0,
      durationSec: 10,
    });
    expect(empty.score).toBe(0);
  });

  it('scores reading_karaoke cleanly across ideal and edge inputs', () => {
    // 70 words in 30 seconds = 140 WPM (ideal 125-165), pause 18% (ideal 10-25%), dynamic 10dB (>=8)
    const ideal = scoreReadingKaraoke({
      totalWords: 70,
      durationSec: 30,
      pauseRatioPct: 18,
      dynamicRangeDb: 10,
    });
    expect(ideal.score).toBe(100);
    expect(ideal.estimatedWpm).toBe(140);

    // Very fast reading with no pauses and flat volume
    const rushed = scoreReadingKaraoke({
      totalWords: 120,
      durationSec: 30, // 240 WPM
      pauseRatioPct: 2,
      dynamicRangeDb: 2,
    });
    expect(rushed.score).toBeGreaterThanOrEqual(0);
    expect(rushed.score).toBeLessThan(40);
    expect(rushed.actionableTip).toContain('nhanh');
  });

  it('computes dynamic range and pitch range helpers safely', () => {
    expect(computeDynamicRangeDb([-30, -28, -27, -26, -15])).toBeGreaterThan(8);
    expect(computeDynamicRangeDb([])).toBe(0);

    expect(computePitchRangeSemitones([110, 120, 140, 180, 220])).toBeGreaterThan(6);
    expect(computePitchRangeSemitones([150])).toBe(0);
  });
});
