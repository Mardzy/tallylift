import { exerciseNames } from './exercise-catalog.ts';
import { defaultKg } from './templates.ts';

const DEFAULT_KG = 20;

/** The placeholder starting weight (kg) of an exercise never logged; 0 is bodyweight. */
export function startingKg(exercise: string): number {
  return defaultKg(exercise) ?? (exerciseNames[exercise]?.equipment === 'body only' ? 0 : DEFAULT_KG);
}
