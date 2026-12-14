/* Tours tombées : la simulation les retire de l'état, l'affichage garde leurs gravats à leur place
   jusqu'à la fin de la partie. */
import type { Batiment, Etat } from '../simulation/types';

const debout = new Map<number, Batiment>();
let ruines: Batiment[] = [];
let dernierTemps = -1;

/** Les tours vues debout puis disparues de l'état ; tout repart à zéro quand une partie recommence. */
export function ruinesDe(etat: Etat): readonly Batiment[] {
  if (etat.temps < dernierTemps) {
    debout.clear();
    ruines = [];
  }
  dernierTemps = etat.temps;
  const presentes = new Set<number>();
  for (const b of etat.batiments)
    if (b.type === 'tour') {
      debout.set(b.id, { ...b, pos: { ...b.pos } });
      presentes.add(b.id);
    }
  for (const [id, b] of debout)
    if (!presentes.has(id)) {
      ruines.push(b);
      debout.delete(id);
    }
  return ruines;
}
