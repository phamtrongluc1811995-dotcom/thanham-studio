import rawSeed from './seed.json';
import type { DayPlan, Exercise, PillarId, PillarInfo, SeedData } from '../core/types/voice';

export const seedData = rawSeed as unknown as SeedData;

export const PILLARS: PillarInfo[] = seedData.pillars;
export const EXERCISES: Exercise[] = seedData.exercises;
export const ROADMAP_14_DAYS: DayPlan[] = seedData.roadmap14Days;
export const BASELINE_CONFIG = seedData.baselineAssessment;

export function getExerciseById(id: string): Exercise | undefined {
  return EXERCISES.find((ex) => ex.id === id);
}

export function getPillarById(id: PillarId): PillarInfo | undefined {
  return PILLARS.find((p) => p.id === id);
}

export function getDayPlan(day: number): DayPlan {
  const clamped = Math.max(1, Math.min(14, Math.round(day)));
  return ROADMAP_14_DAYS.find((d) => d.day === clamped) ?? ROADMAP_14_DAYS[0];
}
