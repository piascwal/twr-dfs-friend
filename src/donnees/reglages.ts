/* Réglages généraux de la partie : tout nombre qui règle le jeu vit ici ou dans les autres fichiers de
   src/donnees/, jamais dans les systèmes. Distances en mètres, durées en secondes. */
import type { Stock } from '../simulation/types';

/** Côté de la carte carrée. */
export const TAILLE_CARTE = 120;
/** Distance d'un QG au bord de la carte. */
export const RECUL_QG = 14;
/** Rayon de l'anneau des emplacements autour du QG. */
export const RAYON_EMPLACEMENTS = 10;
export const NB_EMPLACEMENTS = 8;

/** Pas fixe de la simulation (20 par seconde). */
export const PAS = 1 / 20;

export const STOCK_DEPART: Stock = { pizza: 100, matos: 150, thune: 50 };
/** Revenu de base du QG par seconde, multiplié par son niveau. */
export const REVENU_QG: Stock = { pizza: 1, matos: 1, thune: 0.5 };

/** Intervalle entre deux vagues, et délai avant la première. */
export const INTERVALLE_VAGUE = 25;
export const PREMIERE_VAGUE = 15;
/** Fêtards offerts par le QG à chaque vague, multipliés par son niveau. */
export const FETARDS_QG = 2;
/** Écart entre deux fêtards d'une même vague. */
export const ECART_FETARDS = 1.2;

/** En défense, les fêtards attendent à cette distance devant le QG. */
export const DISTANCE_GARDE = 18;
/** Distance à laquelle un combattant repère un ennemi et quitte sa route. */
export const PORTEE_REPERAGE = 8;

export const HEROS = {
  pvMax: 650,
  vitesse: 7,
  degats: 30,
  portee: 2.2,
  cadence: 0.7,
  reapparition: 10,
  /** Soin par seconde près de son QG. */
  soinBase: 40,
  rayonSoin: 12,
  /** Durée d'affichage d'une pose de frappe. */
  dureeFrappe: 0.25,
  dureeCapacite: 0.45,
};

export const FETARD = {
  pvMax: 120,
  vitesse: 3.2,
  degats: 12,
  portee: 1.6,
  cadence: 1,
  cout: { pizza: 15, matos: 0, thune: 0 } satisfies Stock,
};

/** Réduction de vitesse d'un combattant ralenti. */
export const FACTEUR_RALENTI = 0.5;
/** Vitesse des projectiles des sonos et du QG. */
export const VITESSE_TIR = 22;
/** Rayon de collision d'un bâtiment (les projectiles et les coups le touchent dans ce rayon). */
export const RAYON_BATIMENT = 2.2;
