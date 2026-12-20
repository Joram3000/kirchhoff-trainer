import type { CategoryMeta } from './types';

/** In course order; `group` follows the NET1 week blocks so the tab bar reads like the syllabus. */
export const CATEGORIES: CategoryMeta[] = [
  { id: 'kcl-node', label: 'KCL bij een knooppunt', accent: 'kcl', group: 'Week A–B · Kirchhoff' },
  { id: 'kvl-loop', label: 'KVL in een lus', accent: 'kvl', group: 'Week A–B · Kirchhoff' },
  { id: 'series-vi', label: 'Bronnen in serie (V + I)', accent: 'mixed', group: 'Week A–B · Kirchhoff' },
  { id: 'parallel-vi', label: 'Bronnen in parallel (V + I)', accent: 'mixed', group: 'Week A–B · Kirchhoff' },
  { id: 'power', label: 'Vermogen & tekenconventie', accent: 'mixed', group: 'Week A–B · Kirchhoff' },
  { id: 'series', label: 'Serieschakeling', accent: 'kvl', group: 'Week C · Weerstandsnetwerken' },
  { id: 'parallel', label: 'Parallelschakeling', accent: 'kcl', group: 'Week C · Weerstandsnetwerken' },
  { id: 'mixed', label: 'Gemengde schakeling', accent: 'mixed', group: 'Week C · Weerstandsnetwerken' },
  { id: 'equivalent', label: 'Vervangingsweerstand', accent: 'mixed', group: 'Week C · Weerstandsnetwerken' },
  { id: 'node-voltage', label: 'Knooppuntspanning', accent: 'kcl', group: 'Week D · Knooppuntspanning' },
  { id: 'thevenin', label: 'Thévenin & Norton', accent: 'theorem', group: 'Week E–F · Netwerktheorema’s' },
  { id: 'max-power', label: 'Maximaal vermogen', accent: 'theorem', group: 'Week E–F · Netwerktheorema’s' },
  { id: 'superposition', label: 'Superpositie', accent: 'theorem', group: 'Week E–F · Netwerktheorema’s' },
];

/** Netwerken A, in the order of the homework sheet (Hambley ch. 3 and 5); `group` follows its sections. */
export const NETA_CATEGORIES: CategoryMeta[] = [
  { id: 'c-charge', label: 'Lading en energie', accent: 'cap', group: '§3.1–3.3 · Capaciteit' },
  { id: 'c-dvdt', label: 'i = C·dv/dt', accent: 'cap', group: '§3.1–3.3 · Capaciteit' },
  { id: 'c-integral', label: 'v uit de i-grafiek', accent: 'cap', group: '§3.1–3.3 · Capaciteit' },
  { id: 'c-combo', label: 'Serie en parallel', accent: 'cap', group: '§3.1–3.3 · Capaciteit' },
  { id: 'c-plate', label: 'Vlakke-plaatcondensator', accent: 'cap', group: '§3.1–3.3 · Capaciteit' },
  { id: 'l-didt', label: 'v = L·di/dt', accent: 'ind', group: '§3.4–3.6 · Inductantie' },
  { id: 'l-integral', label: 'i uit de v-grafiek', accent: 'ind', group: '§3.4–3.6 · Inductantie' },
  { id: 'l-combo', label: 'Serie en parallel', accent: 'ind', group: '§3.4–3.6 · Inductantie' },
  { id: 'sine-read', label: 'Sinusoïde aflezen', accent: 'ac', group: '§5.1 · Sinusoïden' },
  { id: 'sine-write', label: 'Sinusoïde opstellen', accent: 'ac', group: '§5.1 · Sinusoïden' },
  { id: 'sine-power', label: 'Effectieve waarde en vermogen', accent: 'ac', group: '§5.1 · Sinusoïden' },
  { id: 'ph-convert', label: 'Fasoren lezen en schrijven', accent: 'ac', group: '§5.2–5.3 · Fasoren en impedantie' },
  { id: 'ph-sum', label: 'Fasoren optellen', accent: 'ac', group: '§5.2–5.3 · Fasoren en impedantie' },
  { id: 'z-element', label: 'Impedantie van L en C', accent: 'ac', group: '§5.2–5.3 · Fasoren en impedantie' },
  { id: 'z-identify', label: 'Element herkennen', accent: 'ac', group: '§5.2–5.3 · Fasoren en impedantie' },
  { id: 'ac-series', label: 'Serieschakeling', accent: 'ac', group: '§5.4 · Netwerken met fasoren' },
  { id: 'ac-parallel', label: 'Parallelschakeling', accent: 'ac', group: '§5.4 · Netwerken met fasoren' },
  { id: 'ac-node', label: 'Knooppuntspanning', accent: 'ac', group: '§5.4 · Netwerken met fasoren' },
  { id: 'ac-power', label: 'Vermogen van een belasting', accent: 'ac', group: '§5.5 · Vermogen bij wisselstroom' },
  { id: 'ac-sources', label: 'Vermogen van bronnen', accent: 'ac', group: '§5.5 · Vermogen bij wisselstroom' },
  { id: 'ac-thevenin', label: 'Thévenin & Norton', accent: 'ac', group: '§5.6 · Thévenin en Norton' },
  { id: 'ac-maxpower', label: 'Maximaal vermogen', accent: 'ac', group: '§5.6 · Thévenin en Norton' },
];

export const ALL_CATEGORIES: CategoryMeta[] = [...CATEGORIES, ...NETA_CATEGORIES];
