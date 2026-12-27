/* Ce qui arrête un héros : le relief et l'eau, mais aussi les bâtiments, les camps et les autels. */
import { bloque, CASES } from './terrain';
import { CASE } from '../donnees/reglages';
import { cabaneCamp, distance, RAYON_CABANE } from './carte';
import { rayonBatiment } from './combat';
import { LIEUX_FONTAINES, RAYON_BASSIN, RAYON_SCENE, SCENES_MASCOTTE } from './lieux';
import type { Etat, Vec } from './types';
import { maisonsDe, RAYON_MAISON } from './village';

export interface Obstacle {
  pos: Vec;
  rayon: number;
}

/** Part du rayon d'un bâtiment qui bloque vraiment (on peut frôler ses angles). */
const EMPRISE = 0.8;

/** Tous les obstacles ronds posés sur la carte. */
export function obstacles(etat: Etat): Obstacle[] {
  return [
    ...etat.batiments.map((b) => ({ pos: b.pos, rayon: rayonBatiment(b.type) * EMPRISE })),
    ...etat.joueurs.flatMap((j) => maisonsDe(j).map((pos) => ({ pos, rayon: RAYON_MAISON }))),
    ...SCENES_MASCOTTE.map((pos) => ({ pos, rayon: RAYON_SCENE })),
    ...LIEUX_FONTAINES.map((pos) => ({ pos, rayon: RAYON_BASSIN })),
    ...etat.camps.map((c) => ({ pos: cabaneCamp(c.pos), rayon: RAYON_CABANE })),
  ];
}

/**
 * On peut aller de `depuis` à `p` si `p` n'est pas dans le relief, ni plus loin dans un obstacle : un héros
 * sur lequel on vient de bâtir peut toujours en sortir.
 */
export function libre(liste: readonly Obstacle[], depuis: Vec, p: Vec): boolean {
  if (bloque(p.x, p.y)) return false;
  for (const o of liste) {
    const d = distance(p, o.pos);
    if (d < o.rayon && d <= distance(depuis, o.pos)) return false;
  }
  return true;
}

/** Une case est prise dès que l'obstacle mord dessus, pas seulement en son centre. */
const MARGE = CASE / 2;

/** Les cases du terrain couvertes par un obstacle rond, pour la recherche de chemin. */
export function casesOccupees(liste: readonly Obstacle[]): Uint8Array {
  const occupees = new Uint8Array(CASES * CASES);
  for (const o of liste) {
    const r = Math.ceil((o.rayon + MARGE) / CASE);
    const cx = Math.floor(o.pos.x / CASE);
    const cy = Math.floor(o.pos.y / CASE);
    for (let y = Math.max(0, cy - r); y <= Math.min(CASES - 1, cy + r); y++)
      for (let x = Math.max(0, cx - r); x <= Math.min(CASES - 1, cx + r); x++)
        if (distance({ x: (x + 0.5) * CASE, y: (y + 0.5) * CASE }, o.pos) < o.rayon + MARGE)
          occupees[y * CASES + x] = 1;
  }
  return occupees;
}
