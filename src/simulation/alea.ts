/* Hasard reproductible : la graine vit dans l'état, donc une partie rejouée avec les mêmes commandes
   donne le même résultat (et l'hôte est seul à tirer au sort). */
import type { Etat } from './types';

/** Nombre entre 0 (inclus) et 1 (exclu), et la graine avance (mulberry32). */
export function alea(etat: Etat): number {
  etat.graine = (etat.graine + 0x6d2b79f5) | 0;
  let t = etat.graine;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const entier = (etat: Etat, max: number): number => Math.floor(alea(etat) * max);

/** Bruit fixe d'une case (le même pour tous et à chaque partie) : sert à dessiner la carte. */
export function bruit(x: number, y: number, sel = 0): number {
  let h = Math.imul(x * 374761393 + y * 668265263 + sel * 2147483647, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
