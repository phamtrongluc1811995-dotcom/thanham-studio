export type PillarId =
  | 'hoi_tho'
  | 'khau_hinh'
  | 'cong_huong'
  | 'tram_bong'
  | 'toc_do_nhan_nha';

export type ExerciseType =
  | 'breathing_timer'
  | 'sustained_sound'
  | 'pitch_glide'
  | 'reading_karaoke';

export type PitchPattern = 'hill' | 'wave' | 'steps_6_tones';

export type PracticeRoomState =
  | 'idle'
  | 'requesting_mic'
  | 'fallback_timer'
  | 'active'
  | 'review'
  | 'summary';

export type UserGoalId = 'clear_speech' | 'strong_breath' | 'less_monotone' | 'no_fillers';

export interface PillarInfo {
  id: PillarId;
  name: string;
  color: string;
}

export interface ScriptLine {
  text: string;
  emphasisWords?: string[];
  pauseHint?: string;
}

export interface BreathingConfig {
  inhaleSec: number;
  holdSec: number;
  exhaleSec: number;
  cycles: number;
  customLabels?: {
    inhale?: string;
    hold?: string;
    exhale?: string;
  };
}

export interface SustainedSoundConfig {
  targetDurationSec: number;
  minDbThreshold: number;
  targetStabilityPct: number;
  promptSound: string;
  reps: number;
}

export interface PitchGlideConfig {
  pattern: PitchPattern;
  durationPerRepSec: number;
  reps: number;
  promptSound: string;
}

export interface ReadingKaraokeConfig {
  targetWpm: number;
  enableRecording: boolean;
  isImpromptu?: boolean;
  scriptLines: ScriptLine[];
}

export type ExerciseConfig =
  | BreathingConfig
  | SustainedSoundConfig
  | PitchGlideConfig
  | ReadingKaraokeConfig;

export interface Exercise {
  id: string;
  title: string;
  pillar: PillarId;
  type: ExerciseType;
  difficulty: 1 | 2 | 3;
  durationSec: number;
  sourceInspiration: string;
  goal: string;
  steps: string[];
  commonMistakes: string[];
  config: ExerciseConfig;
}

export interface DayPlan {
  day: number;
  theme: string;
  focusPillar: PillarId;
  warmupId: string;
  coreId: string;
  practiceId: string;
  dailyTip: string;
}

export interface BaselineAssessmentConfig {
  breathExerciseId: string;
  readingText: string;
  wordCount: number;
  emphasisWords: string[];
}

export interface SeedData {
  version: string;
  locale: string;
  pillars: PillarInfo[];
  baselineAssessment: BaselineAssessmentConfig;
  exercises: Exercise[];
  roadmap14Days: DayPlan[];
}

export interface AudioFrameMetrics {
  db: number; // -100 .. 0 dBFS
  pitchHz: number | null; // 75 .. 450 Hz or null when unvoiced
  isVoiceActive: boolean;
  waveform: Float32Array;
}

export interface SelfCheckCriteria {
  clearArticulation: boolean;
  goodPausing: boolean;
  expressiveTone: boolean;
}

export interface SessionMetrics {
  score: number; // 0 .. 100
  durationSec: number;
  stabilityPct?: number;
  avgPitchHz?: number;
  pitchRangeSemitones?: number;
  pitchMatchPct?: number;
  estimatedWpm?: number;
  pauseRatioPct?: number;
  dynamicRangeDb?: number;
  fillerCount?: number;
  selfCheck?: SelfCheckCriteria;
  usedFallbackTimer?: boolean;
  actionableTip: string;
}

export interface SavedRecording {
  id: string;
  exerciseId: string;
  exerciseTitle: string;
  createdAt: string; // ISO string
  durationSec: number;
  mimeType: string;
  blob: Blob;
  isBaseline: boolean;
  metrics: SessionMetrics;
}

export interface BaselineSummary {
  completedAt: string; // ISO string
  breathDurationSec: number;
  breathStabilityPct: number;
  avgPitchHz: number | null;
  pitchRangeSemitones: number;
  estimatedWpm: number;
  recommendedPillar: PillarId;
  recordingId?: string;
}

export interface SessionHistoryEntry {
  id: string;
  exerciseId: string;
  exerciseTitle: string;
  pillar: PillarId;
  type: ExerciseType;
  completedAt: string; // ISO string
  score: number;
  durationSec: number;
  breathDurationSec?: number;
  stabilityPct?: number;
  estimatedWpm?: number;
  dayNumber?: number;
}
