/* Le plan de la carte peinte : taille des tuiles, codage des hauteurs, et ce que dit la fiche de la banque. */
import { TAILLE_CARTE } from '../donnees/reglages';
import { SIN, type Axes } from './projection';
import type { Vec } from '../simulation/types';

/** Finesse de la peinture, côté d'une tuile en pixels puis en mètres d'écran. */
export const FINESSE = 40;
export const TUILE = 512;
export const COTE_TUILE = TUILE / FINESSE;

/** Hauteurs codées dans une couleur : 0 vaut `BAS`, 255 vaut `BAS + ETENDUE` (mètres). */
export const BAS = -2;
export const ETENDUE = 16;

/** Vue d'ensemble de la carte, affichée le temps que les tuiles arrivent : étendue en mètres d'écran. */
export const LOIN = { largeur: 280, hauteur: 200, finesse: 4 };

/** Décor peint au-delà du bord de la carte, en mètres. */
const DEBORD = 13;

export interface FicheVignette {
  /** Taille en mètres d'écran, et place du pied depuis le coin en bas à gauche. */
  largeur: number;
  hauteur: number;
  pied: [number, number];
}

/** Une créature : sa planche d'images carrées, toutes animations à la suite. */
export interface FicheCreature {
  /** Côté d'une image et hauteur des pieds depuis le bas, en mètres d'écran. */
  cote: number;
  pied: number;
  parLigne: number;
  animations: { nom: string; images: number; fps: number }[];
}

export interface FicheCarte {
  /** Change à chaque cuisson : une image de l'ancienne carte ne se mêle jamais à la nouvelle. */
  cuisson: string;
  vignettes: Record<string, FicheVignette>;
  creatures?: Record<string, FicheCreature>;
}

const surCarte = ({ droite, devant }: Axes, u: number, v: number): boolean => {
  const g = v / SIN;
  const m = TAILLE_CARTE / 2;
  const x = m + droite.x * u + devant.x * g;
  const y = m + droite.y * u + devant.y * g;
  return Math.max(Math.abs(x - m), Math.abs(y - m)) < m + DEBORD;
};

/** Vrai si la tuile (i, j) montre un bout de la carte. */
export function tuileUtile(axes: Axes, i: number, j: number): boolean {
  for (const a of [0, 0.5, 1])
    for (const b of [0, 0.5, 1]) if (surCarte(axes, (i + a) * COTE_TUILE, (j + b) * COTE_TUILE)) return true;
  return false;
}

/** Toutes les tuiles d'une vue. */
export function tuilesDe(axes: Axes): Vec[] {
  const n = Math.ceil(LOIN.largeur / 2 / COTE_TUILE);
  const sortie: Vec[] = [];
  for (let y = -n; y < n; y++) for (let x = -n; x < n; x++) if (tuileUtile(axes, x, y)) sortie.push({ x, y });
  return sortie;
}
