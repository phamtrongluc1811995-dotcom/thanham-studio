import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  BaselineSummary,
  Exercise,
  SessionHistoryEntry,
  SessionMetrics,
  UserGoalId,
} from '../types/voice';
import { getDayPlan } from '../../data/seedData';

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayDateKey(): string {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface ProgressState {
  hasCompletedOnboarding: boolean;
  userGoal: UserGoalId | null;
  currentDay: number; // 1 .. 14
  selectedDay: number; // 1 .. 14 (viewed on Home)
  completedDays: number[];
  completedDaySteps: Record<number, string[]>; // day -> list of completed exerciseIds
  bestScores: Record<string, number>; // exerciseId -> 0..100
  streak: number;
  lastPracticeDate: string | null; // YYYY-MM-DD
  totalPracticeSec: number;
  todayPracticeDate: string; // YYYY-MM-DD
  todayPracticeSec: number;
  vocalSafetyDismissedDate: string | null;
  basePitchHz: number; // calibrated or default 150Hz
  baseline: BaselineSummary | null;
  history: SessionHistoryEntry[];

  completeOnboarding: (goal: UserGoalId) => void;
  setSelectedDay: (day: number) => void;
  setBasePitchHz: (hz: number) => void;
  saveBaseline: (summary: BaselineSummary) => void;
  dismissVocalSafetyForToday: () => void;
  recordSession: (params: {
    exercise: Exercise;
    metrics: SessionMetrics;
    dayNumber?: number;
  }) => void;
  resetProgress: () => void;
}

const initialData = {
  hasCompletedOnboarding: false,
  userGoal: null as UserGoalId | null,
  currentDay: 1,
  selectedDay: 1,
  completedDays: [] as number[],
  completedDaySteps: {} as Record<number, string[]>,
  bestScores: {} as Record<string, number>,
  streak: 0,
  lastPracticeDate: null as string | null,
  totalPracticeSec: 0,
  todayPracticeDate: getTodayDateKey(),
  todayPracticeSec: 0,
  vocalSafetyDismissedDate: null as string | null,
  basePitchHz: 150,
  baseline: null as BaselineSummary | null,
  history: [] as SessionHistoryEntry[],
};

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      ...initialData,

      completeOnboarding: (goal) =>
        set({
          hasCompletedOnboarding: true,
          userGoal: goal,
        }),

      setSelectedDay: (day) =>
        set({
          selectedDay: Math.max(1, Math.min(14, day)),
        }),

      setBasePitchHz: (hz) => {
        if (hz >= 75 && hz <= 400) {
          set({ basePitchHz: Math.round(hz) });
        }
      },

      saveBaseline: (summary) =>
        set((state) => ({
          baseline: summary,
          basePitchHz:
            summary.avgPitchHz && summary.avgPitchHz >= 75 && summary.avgPitchHz <= 400
              ? Math.round(summary.avgPitchHz)
              : state.basePitchHz,
        })),

      dismissVocalSafetyForToday: () =>
        set({
          vocalSafetyDismissedDate: getTodayDateKey(),
        }),

      recordSession: ({ exercise, metrics, dayNumber }) => {
        const state = get();
        const today = getTodayDateKey();
        const yesterday = getYesterdayDateKey();

        // Update streak
        let nextStreak = state.streak;
        if (state.lastPracticeDate === today) {
          nextStreak = Math.max(1, state.streak);
        } else if (state.lastPracticeDate === yesterday) {
          nextStreak = state.streak + 1;
        } else {
          nextStreak = 1;
        }

        // Update daily practice seconds
        const addedSec = Math.max(10, Math.round(metrics.durationSec || exercise.durationSec));
        const nextTodaySec =
          state.todayPracticeDate === today ? state.todayPracticeSec + addedSec : addedSec;

        // Update best score
        const prevBest = state.bestScores[exercise.id] ?? 0;
        const nextBestScores = {
          ...state.bestScores,
          [exercise.id]: Math.max(prevBest, Math.round(metrics.score)),
        };

        // Update day completion if practiced as part of a day
        const nextCompletedDaySteps = { ...state.completedDaySteps };
        let nextCompletedDays = [...state.completedDays];
        let nextCurrentDay = state.currentDay;

        if (dayNumber && dayNumber >= 1 && dayNumber <= 14) {
          const existing = nextCompletedDaySteps[dayNumber] ?? [];
          const updatedSteps = existing.includes(exercise.id)
            ? existing
            : [...existing, exercise.id];
          nextCompletedDaySteps[dayNumber] = updatedSteps;

          const plan = getDayPlan(dayNumber);
          const allRequired = [plan.warmupId, plan.coreId, plan.practiceId];
          const isDayDone = allRequired.every((id) => updatedSteps.includes(id));

          if (isDayDone && !nextCompletedDays.includes(dayNumber)) {
            nextCompletedDays = [...nextCompletedDays, dayNumber].sort((a, b) => a - b);
            if (dayNumber >= nextCurrentDay && dayNumber < 14) {
              nextCurrentDay = dayNumber + 1;
            }
          }
        }

        const entry: SessionHistoryEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          exerciseId: exercise.id,
          exerciseTitle: exercise.title,
          pillar: exercise.pillar,
          type: exercise.type,
          completedAt: new Date().toISOString(),
          score: Math.round(metrics.score),
          durationSec: Math.round(metrics.durationSec),
          breathDurationSec:
            exercise.type === 'sustained_sound' ? Number(metrics.durationSec.toFixed(1)) : undefined,
          stabilityPct: metrics.stabilityPct,
          estimatedWpm: metrics.estimatedWpm,
          dayNumber,
        };

        set({
          streak: nextStreak,
          lastPracticeDate: today,
          totalPracticeSec: state.totalPracticeSec + addedSec,
          todayPracticeDate: today,
          todayPracticeSec: nextTodaySec,
          bestScores: nextBestScores,
          completedDaySteps: nextCompletedDaySteps,
          completedDays: nextCompletedDays,
          currentDay: nextCurrentDay,
          history: [entry, ...state.history].slice(0, 120),
        });
      },

      resetProgress: () =>
        set({
          ...initialData,
          todayPracticeDate: getTodayDateKey(),
        }),
    }),
    {
      name: 'thanham-studio-progress-v1',
    }
  )
);
