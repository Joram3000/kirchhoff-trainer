import { num, unitTex } from '../utils/tex';

/** The quantities of the bucket playground, each with its own color (see `.bk-*` in app.css). */
export type Quantity = 'q' | 'v' | 'i' | 'C' | 'w' | 'p' | 't';

/** A TeX fragment in the color of its quantity. */
export const c = (kind: Quantity, tex: string) => `\\htmlClass{bk-${kind}}{${tex}}`;

/** A value with its unit, colored; in parentheses when negative and `paren` is set (for products). */
export function u(kind: Quantity, value: number, unit: string, paren = false): string {
  const body = `${num(value)}\\,${unitTex(unit)}`;
  return c(kind, paren && value < 0 ? `(${body})` : body);
}
