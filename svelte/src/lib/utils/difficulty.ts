import type { CategoryId } from '../types';

/** Categories whose generator grows the circuit (more resistors, more nodes) as the streak climbs. */
export const SCALING_CATEGORIES: readonly CategoryId[] = [
  'series',
  'parallel',
  'mixed',
  'equivalent',
  'node-voltage',
  'thevenin',
  'max-power',
  'superposition',
  'c-combo',
  'l-combo',
  'ph-sum',
  'ac-series',
  'ac-parallel',
  'ac-node',
  'ac-thevenin',
  'ac-maxpower',
];

/** Correct answers in a row per extra level, where it differs from the default of 5. */
const LEVEL_STEP: Partial<Record<CategoryId, number>> = {
  // Three answers per circuit; the oefentoets form (level 2) should show up after 4 correct.
  superposition: 2,
};

/** Every few correct answers in a row unlocks one more component, up to `maxLevel` extra. */
export function difficultyLevel(streak: number, categoryId?: CategoryId, maxLevel = 2): number {
  const step = (categoryId && LEVEL_STEP[categoryId]) || 5;
  return Math.min(maxLevel, Math.floor(streak / step));
}
