/* Quel modèle, à quelle taille et avec quels gestes, pour chaque personnage du jeu. */
import type { GenreUnite } from '../../simulation/types';
import { AILE, DEBOUT, FIGURINE, QUADRUPEDE, type Os } from '../sculpture/os';
import type { Style } from './gestes';

export interface Modele {
  id: string;
  squelette: readonly Os[];
  famille: 'debout' | 'quadrupede' | 'aile';
  style: Style;
  taille: number;
  /** Finesse de la sculpture (mètres), et nombre dessiné au plus. */
  pas: number;
  max: number;
  /** Mètres parcourus en un pas complet, au gabarit de la sculpture. */
  foulee: number;
  /** Grosseur de la tête (les enfants l'ont plus grande). */
  tete?: number;
}

const debout = (id: string, style: Style, taille: number, pas: number, max: number): Modele => ({
  id,
  squelette: DEBOUT,
  famille: 'debout',
  style,
  taille,
  pas,
  max,
  foulee: 2.6,
});

const STYLES: Record<string, Style> = {
  mat: 'lourd',
  bubu: 'lourd',
  jbm: 'lance',
  clem: 'lourd',
  elo: 'lourd',
  roulie: 'baton',
  lolo: 'tir',
  'mar-1': 'lance',
  roro: 'lourd',
  soso: 'lames',
  tom: 'poings',
  jbg: 'baton',
  roulian: 'baton',
  indianne: 'orbe',
};

/** Les héros sont des figurines : courts sur pattes, mais bien lisibles à l'écran. */
export const TAILLE_HEROS = 1.62;

export const modeleHeros = (perso: string): Modele => ({
  ...debout(perso, STYLES[perso] ?? 'lourd', TAILLE_HEROS, 0.021, 4),
  squelette: FIGURINE,
  foulee: 1.7,
  // le petit gardien : plus court, et la tête d'autant plus grosse
  ...(perso === 'mar-1' ? { taille: TAILLE_HEROS * 0.86, tete: 1.1 } : {}),
});

const bete = (id: string, taille: number, pas: number, max: number): Modele => ({
  id,
  squelette: QUADRUPEDE,
  famille: 'quadrupede',
  style: 'lourd',
  taille,
  pas,
  max,
  foulee: 1.7,
});
const aile = (id: string, taille: number): Modele => ({
  ...bete(id, taille, 0.028, 1),
  squelette: AILE,
  famille: 'aile',
});

/** Les sentinelles : grosse tête, comme les figurines des héros. */
const trapu = (...a: Parameters<typeof debout>): Modele => ({ ...debout(...a), tete: 1.45 });

const GARDE = trapu('garde', 'lourd', 0.92, 0.042, 90);
const ARCANISTE = trapu('arcaniste', 'baton', 0.92, 0.042, 60);
const COLOSSE = trapu('colosse', 'colosse', 1.4, 0.042, 30);
const RODEUR = bete('rodeur', 1.15, 0.036, 30);
const BRUTE = debout('brute', 'lourd', 1.95, 0.032, 6);
const TITAN = bete('titan', 2.7, 0.028, 1);
/** Les trois gardiens géants, dans l'ordre de la simulation (phénix, taureau, cigale). */
const GARDIENS = [aile('phenix', 2.7), bete('taureau', 2.3, 0.028, 1), aile('cigale', 2.4)];

export function modeleUnite(genre: GenreUnite, sorte: number): Modele {
  switch (genre) {
    case 'melee':
      return GARDE;
    case 'distance':
      return ARCANISTE;
    case 'super':
      return COLOSSE;
    case 'bestiole':
      return RODEUR;
    case 'chef':
      return BRUTE;
    case 'boss':
      return TITAN;
    case 'mascotte':
      return GARDIENS[sorte] ?? (GARDIENS[0] as Modele);
  }
}

export const MODELES_UNITES: readonly Modele[] = [
  GARDE,
  ARCANISTE,
  COLOSSE,
  RODEUR,
  BRUTE,
  TITAN,
  ...GARDIENS,
];

/** Hauteur de la tête d'un modèle, pour y poser sa barre de vie. */
export const sommetModele = (m: Modele): number =>
  m.taille *
  (m.squelette === FIGURINE ? 1.95 : m.famille === 'debout' ? 2.25 : m.famille === 'aile' ? 2.6 : 1.85);
