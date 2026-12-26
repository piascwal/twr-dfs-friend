/* Lecture d'une sculpture en un point : à quelle distance est la surface, et quel trait lui donne sa couleur. */
import type { Trait } from './sculpture';

export interface Lecture {
  d: number;
  /** Le trait qui donne sa couleur à cet endroit. */
  trait: Trait | null;
}

/** Distance à la sculpture en ne lisant que `traits`. */
export function lis(traits: readonly Trait[], x: number, y: number, z: number, sortie?: Lecture): number {
  let d = 1e6;
  let trait: Trait | null = null;
  /** Plus petite distance brute : c'est la forme la plus proche qui donne la couleur, même dans un fondu. */
  let proche = 1e6;
  for (const t of traits) {
    const v = t.forme.distance(x, y, z);
    if (t.mode === 'peint') {
      if (v < 0) trait = t;
      continue;
    }
    if (t.mode === 'creuse') {
      if (-v > d) {
        d = -v;
        trait = t;
      }
      continue;
    }
    if (v < proche) {
      proche = v;
      trait = t;
    }
    if (t.fond > 0) {
      const h = Math.max(0, t.fond - Math.abs(d - v)) / t.fond;
      d = Math.min(d, v) - h * h * t.fond * 0.25;
    } else d = Math.min(d, v);
  }
  if (sortie) {
    sortie.d = d;
    sortie.trait = trait;
  }
  return d;
}
