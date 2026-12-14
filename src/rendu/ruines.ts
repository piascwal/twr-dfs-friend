/* Bâtiments tombés : la simulation les retire de l'état, l'affichage garde leurs gravats à leur place,
   jusqu'à ce qu'on reconstruise dessus ou que la partie recommence. */
import type { Batiment, Etat, Vec } from '../simulation/types';

const debout = new Map<number, Batiment>();
let ruines: Batiment[] = [];
let dernierTemps = -1;

/** Distance en dessous de laquelle un bâtiment debout recouvre des gravats (reconstruit au même endroit). */
const MEME_PLACE = 1;
const recouvre = (a: Vec, b: Vec): boolean => Math.hypot(a.x - b.x, a.y - b.y) < MEME_PLACE;

/** Les bâtiments vus debout puis disparus de l'état ; tout repart à zéro quand une partie recommence. */
export function ruinesDe(etat: Etat): readonly Batiment[] {
  if (etat.temps < dernierTemps) {
    debout.clear();
    ruines = [];
  }
  dernierTemps = etat.temps;
  const presents = new Set<number>();
  for (const b of etat.batiments) {
    debout.set(b.id, { ...b, pos: { ...b.pos } });
    presents.add(b.id);
  }
  for (const [id, b] of debout)
    if (!presents.has(id)) {
      ruines.push(b);
      debout.delete(id);
    }
  if (ruines.length) ruines = ruines.filter((g) => !etat.batiments.some((b) => recouvre(b.pos, g.pos)));
  return ruines;
}
