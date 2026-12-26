/* Ce que fait une capacité, en quelques mots, avec la puissance du moment du héros. */
import type { Capacite } from '../donnees/capacites';

export const arrondi = (v: number): string =>
  Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');

/** `f` : multiplicateur de puissance du héros. */
export function texteCapacite(c: Capacite, f: number): string {
  const stun = 'etourdit' in c && c.etourdit > 0 ? `, étourdit ${arrondi(c.etourdit)} s` : '';
  switch (c.genre) {
    case 'projectile':
      return `${Math.round(c.degats * f)} dégâts, portée ${c.portee} m${c.perforant ? ', traverse' : ''}${stun}`;
    case 'zone':
      return `${Math.round(c.degats * f)} dégâts autour (${arrondi(c.rayon)} m)${c.ralentit > 0 ? ', ralentit' : ''}${stun}`;
    case 'ruee':
      return `ruée de ${c.distance} m, ${Math.round(c.degats * f)} dégâts${stun}`;
    case 'soin':
      return `soigne ${Math.round(c.soin * f)} PV autour (${arrondi(c.rayon)} m)`;
  }
}
