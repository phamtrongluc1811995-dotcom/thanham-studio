import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioEngine, classifyMicError, type MicErrorInfo } from '../../../core/audio/AudioEngine';
import { VoiceRecorder, type RecordingResult } from '../../../core/audio/recorder';
import { saveRecording } from '../../../core/storage/audioVault';
import { useProgressStore } from '../../../core/storage/progressStore';
import type {
  BreathingConfig,
  Exercise,
  PitchGlideConfig,
  PracticeRoomState,
  ReadingKaraokeConfig,
  SelfCheckCriteria,
  SessionMetrics,
  SustainedSoundConfig,
} from '../../../core/types/voice';
import {
  computeDynamicRangeDb,
  computePitchRangeSemitones,
  scoreBreathingSession,
  scorePitchGlide,
  scoreReadingKaraoke,
  scoreSustainedSound,
} from '../scoring';

export interface ActiveAccumulator {
  startedAt: number;
  activeMs: number;
  totalMs: number;
  dbSamples: number[];
  pitchSamples: number[];
  matchedPitchFrames: number;
  totalVoicedFrames: number;
  completedCycles: number;
  bestHoldSec: number;
  stabilityPct: number;
}

function createEmptyAccumulator(): ActiveAccumulator {
  return {
    startedAt: performance.now(),
    activeMs: 0,
    totalMs: 0,
    dbSamples: [],
    pitchSamples: [],
    matchedPitchFrames: 0,
    totalVoicedFrames: 0,
    completedCycles: 0,
    bestHoldSec: 0,
    stabilityPct: 0,
  };
}

function countWordsInLines(config: ReadingKaraokeConfig): number {
  return config.scriptLines
    .map((l) =>
      l.text
        .replace(/\[[^\]]+\]/g, '')
        .replace(/\/\/|\//g, ' ')
        .replace(/\*\*/g, '')
        .trim()
    )
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

export function usePracticeSession(exercise: Exercise | undefined, dayNumber?: number) {
  const [roomState, setRoomState] = useState<PracticeRoomState>('idle');
  const [micError, setMicError] = useState<MicErrorInfo | null>(null);
  const [usedFallbackTimer, setUsedFallbackTimer] = useState(false);
  const [recording, setRecording] = useState<RecordingResult | null>(null);
  const [fillerCount, setFillerCount] = useState(0);
  const [selfCheck, setSelfCheck] = useState<SelfCheckCriteria>({
    clearArticulation: true,
    goodPausing: true,
    expressiveTone: true,
  });
  const [metrics, setMetrics] = useState<SessionMetrics | null>(null);

  const audioEngineRef = useRef<AudioEngine | null>(null);
  const recorderRef = useRef<VoiceRecorder | null>(null);
  const accRef = useRef<ActiveAccumulator>(createEmptyAccumulator());

  const recordSession = useProgressStore((s) => s.recordSession);
  const setBasePitchHz = useProgressStore((s) => s.setBasePitchHz);

  const stopAudioHard = useCallback(() => {
    if (recorderRef.current) {
      recorderRef.current.cancel();
      recorderRef.current = null;
    }
    if (audioEngineRef.current) {
      audioEngineRef.current.stop();
      audioEngineRef.current = null;
    }
  }, []);

  // Reset when exercise changes & always stop mic on unmount
  useEffect(() => {
    stopAudioHard();
    setRoomState('idle');
    setMicError(null);
    setUsedFallbackTimer(false);
    setRecording(null);
    setFillerCount(0);
    setMetrics(null);
    accRef.current = createEmptyAccumulator();

    return () => {
      stopAudioHard();
    };
  }, [exercise?.id, stopAudioHard]);

  const startSession = useCallback(async () => {
    if (!exercise) return;
    setMicError(null);
    setRecording(null);
    setFillerCount(0);
    setMetrics(null);
    accRef.current = createEmptyAccumulator();

    // breathing_timer does not require a microphone
    if (exercise.type === 'breathing_timer') {
      setUsedFallbackTimer(false);
      setRoomState('active');
      return;
    }

    setRoomState('requesting_mic');

    try {
      const engine = new AudioEngine();
      const stream = await engine.start();
      audioEngineRef.current = engine;
      setUsedFallbackTimer(false);

      // Start MediaRecorder for reading_karaoke or sustained_sound
      if (exercise.type === 'reading_karaoke' || exercise.type === 'sustained_sound') {
        const rec = new VoiceRecorder();
        rec.start(stream);
        recorderRef.current = rec;
      }

      accRef.current = createEmptyAccumulator();
      setRoomState('active');
    } catch (err) {
      stopAudioHard();
      setMicError(classifyMicError(err));
      setRoomState('fallback_timer');
    }
  }, [exercise, stopAudioHard]);

  const startFallbackTimer = useCallback(() => {
    stopAudioHard();
    setUsedFallbackTimer(true);
    setMicError(null);
    accRef.current = createEmptyAccumulator();
    setRoomState('active');
  }, [stopAudioHard]);

  const finalizeAndSave = useCallback(
    async (
      computedMetrics: SessionMetrics,
      recResult: RecordingResult | null
    ) => {
      if (!exercise) return;
      setMetrics(computedMetrics);
      setRoomState('summary');

      // Persist session progress & streak
      recordSession({
        exercise,
        metrics: computedMetrics,
        dayNumber,
      });

      // Calibrate basePitchHz if we captured reliable speech pitch
      if (computedMetrics.avgPitchHz && computedMetrics.avgPitchHz >= 80 && computedMetrics.avgPitchHz <= 350) {
        setBasePitchHz(computedMetrics.avgPitchHz);
      }

      // Persist audio Blob to IndexedDB vault
      if (recResult && recResult.blob.size > 0) {
        try {
          await saveRecording({
            id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            exerciseId: exercise.id,
            exerciseTitle: exercise.title,
            createdAt: new Date().toISOString(),
            durationSec: recResult.durationSec,
            mimeType: recResult.mimeType,
            blob: recResult.blob,
            isBaseline: false,
            metrics: computedMetrics,
          });
        } catch {
          // Non-fatal if IndexedDB quota is full
        }
      }
    },
    [exercise, dayNumber, recordSession, setBasePitchHz]
  );

  const computeCurrentMetrics = useCallback(
    (overrideCheck?: SelfCheckCriteria): SessionMetrics => {
      const acc = accRef.current;
      const elapsedSec = Math.max(0.5, (performance.now() - acc.startedAt) / 1000);

      if (!exercise) {
        return { score: 0, durationSec: 0, actionableTip: '' };
      }

      if (exercise.type === 'breathing_timer') {
        const cfg = exercise.config as BreathingConfig;
        return scoreBreathingSession({
          completedCycles: acc.completedCycles,
          targetCycles: cfg.cycles,
          durationSec: elapsedSec,
        });
      }

      if (exercise.type === 'sustained_sound') {
        const cfg = exercise.config as SustainedSoundConfig;
        const measuredHold = usedFallbackTimer
          ? elapsedSec
          : Math.max(acc.bestHoldSec, acc.activeMs / 1000);
        return scoreSustainedSound({
          actualDurationSec: measuredHold,
          targetDurationSec: cfg.targetDurationSec,
          stabilityPct: acc.stabilityPct,
          usedFallbackTimer,
        });
      }

      if (exercise.type === 'pitch_glide') {
        const pitchRange = computePitchRangeSemitones(acc.pitchSamples);
        const avgPitch =
          acc.pitchSamples.length > 0
            ? acc.pitchSamples.reduce((a, b) => a + b, 0) / acc.pitchSamples.length
            : undefined;
        return scorePitchGlide({
          matchedFrames: acc.matchedPitchFrames,
          totalVoicedFrames: acc.totalVoicedFrames,
          pitchRangeSemitones: pitchRange,
          durationSec: elapsedSec,
          avgPitchHz: avgPitch,
          usedFallbackTimer,
        });
      }

      // reading_karaoke
      const cfg = exercise.config as ReadingKaraokeConfig;
      const totalWords = countWordsInLines(cfg);
      const pauseRatioPct =
        acc.totalMs > 0 ? ((acc.totalMs - acc.activeMs) / acc.totalMs) * 100 : 15;
      const dynamicRangeDb = computeDynamicRangeDb(acc.dbSamples);
      const pitchRangeSemitones = computePitchRangeSemitones(acc.pitchSamples);
      const avgPitchHz =
        acc.pitchSamples.length > 0
          ? acc.pitchSamples.reduce((a, b) => a + b, 0) / acc.pitchSamples.length
          : undefined;

      return scoreReadingKaraoke({
        totalWords,
        durationSec: elapsedSec,
        pauseRatioPct,
        dynamicRangeDb,
        avgPitchHz,
        pitchRangeSemitones,
        fillerCount: cfg.isImpromptu ? fillerCount : undefined,
        selfCheck: overrideCheck ?? selfCheck,
        isImpromptu: cfg.isImpromptu,
        usedFallbackTimer,
      });
    },
    [exercise, usedFallbackTimer, fillerCount, selfCheck]
  );

  const finishActivePhase = useCallback(async () => {
    if (!exercise) return;

    // Stop recorder first (before stopping tracks) so final blob flushes cleanly
    let recResult: RecordingResult | null = null;
    if (recorderRef.current) {
      recResult = await recorderRef.current.stop();
      recorderRef.current = null;
    }

    // Immediately stop microphone tracks to turn off OS mic badge
    if (audioEngineRef.current) {
      audioEngineRef.current.stop();
      audioEngineRef.current = null;
    }

    setRecording(recResult);

    // Go to 'review' state for reading_karaoke or when a recording exists (Trung Voice Thu-Nghe-Sua loop)
    if (exercise.type === 'reading_karaoke' || recResult !== null) {
      setRoomState('review');
    } else {
      const m = computeCurrentMetrics();
      await finalizeAndSave(m, null);
    }
  }, [exercise, computeCurrentMetrics, finalizeAndSave]);

  const confirmReviewAndSave = useCallback(async () => {
    const m = computeCurrentMetrics(selfCheck);
    await finalizeAndSave(m, recording);
  }, [computeCurrentMetrics, selfCheck, finalizeAndSave, recording]);

  const retryExercise = useCallback(() => {
    stopAudioHard();
    setRecording(null);
    setMetrics(null);
    setFillerCount(0);
    accRef.current = createEmptyAccumulator();
    setRoomState('idle');
  }, [stopAudioHard]);

  const exercisePitchConfig =
    exercise?.type === 'pitch_glide' ? (exercise.config as PitchGlideConfig) : null;

  return {
    roomState,
    micError,
    usedFallbackTimer,
    recording,
    metrics,
    fillerCount,
    setFillerCount,
    selfCheck,
    setSelfCheck,
    audioEngineRef,
    accRef,
    exercisePitchConfig,
    startSession,
    startFallbackTimer,
    finishActivePhase,
    confirmReviewAndSave,
    retryExercise,
    stopAudioHard,
  };
}
