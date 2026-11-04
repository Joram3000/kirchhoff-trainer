import { getContext, setContext } from 'svelte';

/**
 * Arrowhead marker ids are unique per diagram: `url(#id)` resolves to the first
 * element with that id in the whole document, and when that one sits inside a
 * hidden view (e.g. the always-mounted lab) browsers draw no arrowheads at all.
 */
const KEY = Symbol('arrow-markers');

export interface ArrowMarkers {
  neutral: string;
  accent: string;
}

export function setArrowMarkers(uid: string): ArrowMarkers {
  return setContext(KEY, { neutral: `arrowhead-neutral-${uid}`, accent: `arrowhead-accent-${uid}` });
}

/** Call during component init; returns a resolver from accent flag to `url(#…)`. */
export function useArrowMarkers(): (accent: boolean) => string {
  const ids = getContext<ArrowMarkers | undefined>(KEY) ?? { neutral: 'arrowhead-neutral', accent: 'arrowhead-accent' };
  return (accent) => `url(#${accent ? ids.accent : ids.neutral})`;
}
