/* Les squelettes : pour chaque os, son parent et son articulation (mètres, au repos). Un personnage fait
   face à +z ; sa gauche est du côté +x. */
import type { V3 } from './formes';

export interface Os {
  parent: number;
  pivot: V3;
}

/** Os d'un personnage debout. */
export const O = {
  bassin: 0,
  torse: 1,
  tete: 2,
  brasG: 3,
  avantG: 4,
  mainG: 5,
  brasD: 6,
  avantD: 7,
  mainD: 8,
  cuisseG: 9,
  molletG: 10,
  cuisseD: 11,
  molletD: 12,
  /** Cape, robe ou queue de cheval : suit le mouvement avec du retard. */
  traine: 13,
  /** Ce qui flotte autour du héros (orbe, cartes, halo). */
  flotte: 14,
} as const;

export const NOMBRE_OS = 15;

const SYMETRIQUES: Record<number, number> = {
  [O.brasG]: O.brasD,
  [O.avantG]: O.avantD,
  [O.mainG]: O.mainD,
  [O.cuisseG]: O.cuisseD,
  [O.molletG]: O.molletD,
};
export const osMiroir = (o: number): number => SYMETRIQUES[o] ?? o;

const EPAULE: V3 = [0.25, 1.42, 0];
const COUDE: V3 = [0.44, 1.14, 0.0];
const POIGNET: V3 = [0.58, 0.87, 0.06];
const HANCHE: V3 = [0.12, 0.92, 0];
const GENOU: V3 = [0.15, 0.51, 0.02];

/** Points de repère du corps au repos, du côté gauche. */
export const REPERES = { EPAULE, COUDE, POIGNET, HANCHE, GENOU, CHEVILLE: [0.16, 0.12, -0.02] as V3 };

const droite = (v: V3): V3 => [-v[0], v[1], v[2]];

/** Points de repère des figurines : grosse tête, corps court. */
export const CARTOON = {
  EPAULE: [0.25, 0.89, 0] as V3,
  COUDE: [0.395, 0.71, 0] as V3,
  POIGNET: [0.505, 0.555, 0.045] as V3,
  HANCHE: [0.12, 0.5, 0] as V3,
  GENOU: [0.135, 0.31, 0.01] as V3,
};

export const DEBOUT: readonly Os[] = [
  { parent: -1, pivot: [0, 0.95, 0] },
  { parent: 0, pivot: [0, 1.05, 0] },
  { parent: 1, pivot: [0, 1.55, 0] },
  { parent: 1, pivot: EPAULE },
  { parent: 3, pivot: COUDE },
  { parent: 4, pivot: POIGNET },
  { parent: 1, pivot: droite(EPAULE) },
  { parent: 6, pivot: droite(COUDE) },
  { parent: 7, pivot: droite(POIGNET) },
  { parent: 0, pivot: HANCHE },
  { parent: 9, pivot: GENOU },
  { parent: 0, pivot: droite(HANCHE) },
  { parent: 11, pivot: droite(GENOU) },
  { parent: 1, pivot: [0, 1.4, -0.14] },
  { parent: 1, pivot: [0, 1.3, 0] },
];

/** Squelette des figurines (héros). */
export const FIGURINE: readonly Os[] = [
  { parent: -1, pivot: [0, 0.56, 0] },
  { parent: 0, pivot: [0, 0.6, 0] },
  { parent: 1, pivot: [0, 1.02, 0] },
  { parent: 1, pivot: CARTOON.EPAULE },
  { parent: 3, pivot: CARTOON.COUDE },
  { parent: 4, pivot: CARTOON.POIGNET },
  { parent: 1, pivot: droite(CARTOON.EPAULE) },
  { parent: 6, pivot: droite(CARTOON.COUDE) },
  { parent: 7, pivot: droite(CARTOON.POIGNET) },
  { parent: 0, pivot: CARTOON.HANCHE },
  { parent: 9, pivot: CARTOON.GENOU },
  { parent: 0, pivot: droite(CARTOON.HANCHE) },
  { parent: 11, pivot: droite(CARTOON.GENOU) },
  { parent: 1, pivot: [0, 0.95, -0.14] },
  { parent: 1, pivot: [0, 0.85, 0] },
];

/** Même numérotation pour les bêtes : pattes avant à la place des bras, queue et mâchoire à la fin. */
export const QUADRUPEDE: readonly Os[] = [
  { parent: -1, pivot: [0, 0.85, -0.35] },
  { parent: 0, pivot: [0, 0.95, 0.1] },
  { parent: 1, pivot: [0, 1.05, 0.55] },
  { parent: 1, pivot: [0.24, 0.85, 0.38] },
  { parent: 3, pivot: [0.27, 0.44, 0.42] },
  { parent: 4, pivot: [0.27, 0.1, 0.42] },
  { parent: 1, pivot: [-0.24, 0.85, 0.38] },
  { parent: 6, pivot: [-0.27, 0.44, 0.42] },
  { parent: 7, pivot: [-0.27, 0.1, 0.42] },
  { parent: 0, pivot: [0.22, 0.85, -0.42] },
  { parent: 9, pivot: [0.25, 0.44, -0.5] },
  { parent: 0, pivot: [-0.22, 0.85, -0.42] },
  { parent: 11, pivot: [-0.25, 0.44, -0.5] },
  { parent: 0, pivot: [0, 0.95, -0.65] },
  { parent: 2, pivot: [0, 0.98, 0.72] },
];

/** Créatures ailées : les bras sont des ailes, attachées haut dans le dos. */
export const AILE: readonly Os[] = [
  { parent: -1, pivot: [0, 1.0, 0] },
  { parent: 0, pivot: [0, 1.1, 0] },
  { parent: 1, pivot: [0, 1.55, 0.2] },
  { parent: 1, pivot: [0.18, 1.35, -0.05] },
  { parent: 3, pivot: [0.75, 1.5, -0.1] },
  { parent: 4, pivot: [1.3, 1.5, -0.2] },
  { parent: 1, pivot: [-0.18, 1.35, -0.05] },
  { parent: 6, pivot: [-0.75, 1.5, -0.1] },
  { parent: 7, pivot: [-1.3, 1.5, -0.2] },
  { parent: 0, pivot: [0.12, 0.85, 0] },
  { parent: 9, pivot: [0.14, 0.45, 0.05] },
  { parent: 0, pivot: [-0.12, 0.85, 0] },
  { parent: 11, pivot: [-0.14, 0.45, 0.05] },
  { parent: 0, pivot: [0, 1.0, -0.3] },
  { parent: 2, pivot: [0, 1.6, 0.35] },
];
