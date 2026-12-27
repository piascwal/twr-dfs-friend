/* Les maisons du village : quatre de plus autour de la citadelle à chaque nouvel âge. Elles n'ont pas de
   rôle, mais elles bloquent le passage ; elles se tiennent à l'écart des avenues et des emplacements. */
import { autourDuQg, SIEGES } from './carte';
import type { Joueur, Vec } from './types';

const PAR_AGE = 4;
/** Dans le repère du coin, comme les emplacements à bâtir ; dans l'ordre d'arrivée. */
const MAISONS_LOCALES: readonly Vec[] = [
  { x: -15, y: -3 },
  { x: -3, y: -15 },
  { x: -14, y: -10 },
  { x: -10, y: -14 },
  { x: -16, y: 4 },
  { x: 4, y: -16 },
  { x: -16, y: 11 },
  { x: 11, y: -16 },
  { x: -15, y: -16 },
  { x: -7, y: 18 },
  { x: 18, y: -7 },
  { x: -14, y: 17 },
];
export const RAYON_MAISON = 1.4;

const MAISONS = SIEGES.map((s) => autourDuQg(s, MAISONS_LOCALES));

/** Les maisons debout de ce joueur (aucune à l'avant-poste). */
export const maisonsDe = (j: Joueur): readonly Vec[] =>
  j.vivant ? (MAISONS[j.siege] ?? []).slice(0, (j.age - 1) * PAR_AGE) : [];
