import type { CategoryMeta, PeriodId, View } from './types';
import { CATEGORIES, NETA_CATEGORIES } from './categories';

/** A course period: its own page with practice tabs, theory and (for periode 2) the homework. */
export interface PeriodMeta {
  id: PeriodId;
  /** Name in the period switch and the tab title. */
  name: string;
  /** One line on what it covers, under the name. */
  scope: string;
  subtitle: string;
  /** The page's address: index.html#… */
  hash: string;
  /** An earlier address, still accepted so old links keep working. */
  oldHash?: string;
  categories: CategoryMeta[];
  nav: { id: View; label: string }[];
}

export const PERIODS: Record<PeriodId, PeriodMeta> = {
  net1: {
    id: 'net1',
    name: 'Periode 1',
    scope: 'Gelijkstroom: Kirchhoff t/m Thévenin',
    subtitle: 'Periode 1 — van KCL tot Thévenin en superpositie',
    hash: '#periode-1',
    oldHash: '#net1',
    categories: CATEGORIES,
    nav: [
      { id: 'practice', label: 'Oefenen' },
      { id: 'lab', label: 'Speeltuin' },
      { id: 'exam', label: 'Tentamenhoek' },
    ],
  },
  neta: {
    id: 'neta',
    name: 'Periode 2',
    scope: 'Condensatoren, spoelen en wisselstroom',
    subtitle: 'Periode 2 — condensatoren, spoelen en wisselstroom (Hambley H3 en H5)',
    hash: '#periode-2',
    oldHash: '#netwerken-a',
    categories: NETA_CATEGORIES,
    nav: [
      { id: 'practice', label: 'Oefenen' },
      { id: 'lab', label: 'Speeltuin' },
      { id: 'homework', label: 'Huiswerk' },
    ],
  },
};

export const PERIOD_ORDER: PeriodId[] = ['net1', 'neta'];

export function periodFromHash(hash: string): PeriodId | null {
  return PERIOD_ORDER.find((id) => PERIODS[id].hash === hash || PERIODS[id].oldHash === hash) ?? null;
}
