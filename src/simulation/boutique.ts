/* Boutique du QG : le héros achète ses objets (3 au plus) quand il est près de son QG, et peut en revendre
   un pour la moitié de son prix afin de faire de la place. */
import { OBJETS_MAX, objetParId } from '../donnees/progression';
import { BOUTIQUE } from '../donnees/reglages';
import { distance, positionQg } from './carte';
import { annonce, joueurDe } from './etat';
import { ajustePv } from './progression';
import type { Etat, Heros, Siege } from './types';

/** Le héros d'un joueur s'il est debout près de son QG (là où est la boutique). */
export function herosALaBoutique(etat: Etat, siege: Siege): Heros | null {
  const h = etat.heros.find((x) => x.siege === siege);
  if (!h || h.reapparition > 0) return null;
  return distance(h.pos, positionQg(siege)) <= BOUTIQUE.rayon ? h : null;
}

export function achete(etat: Etat, siege: Siege, id: string): void {
  const h = herosALaBoutique(etat, siege);
  const j = joueurDe(etat, siege);
  const o = objetParId(id);
  if (!h || !j || !o || h.objets.includes(id) || h.objets.length >= OBJETS_MAX) return;
  if (j.stock[BOUTIQUE.monnaie] < o.prix) return;
  j.stock[BOUTIQUE.monnaie] -= o.prix;
  h.objets.push(id);
  ajustePv(etat, h);
  annonce(etat, `${o.nom} : ${o.texte}`, siege);
  etat.sons.push('coffre');
}

export function vend(etat: Etat, siege: Siege, id: string): void {
  const h = herosALaBoutique(etat, siege);
  const j = joueurDe(etat, siege);
  const o = objetParId(id);
  if (!h || !j || !o || !h.objets.includes(id)) return;
  h.objets = h.objets.filter((x) => x !== id);
  j.stock[BOUTIQUE.monnaie] += Math.round(o.prix * BOUTIQUE.revente);
  ajustePv(etat, h);
}
