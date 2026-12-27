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

const EPAULE: V3 = [0.25, 1.42, 0];
const COUDE: V3 = [0.44, 1.14, 0.0];
const POIGNET: V3 = [0.58, 0.87, 0.06];
const HANCHE: V3 = [0.12, 0.92, 0];
const GENOU: V3 = [0.15, 0.51, 0.02];

/** Points de repère du corps au repos, du côté gauche. */
export const REPERES = { EPAULE, COUDE, POIGNET, HANCHE, GENOU, CHEVILLE: [0.16, 0.12, -0.02] as V3 };

const SYMETRIQUES: Record<number, number> = {
  [O.brasG]: O.brasD,
  [O.avantG]: O.avantD,
  [O.mainG]: O.mainD,
  [O.cuisseG]: O.cuisseD,
  [O.molletG]: O.molletD,
};
/** L'os droit qui répond à un os gauche (créatures). */
export const osMiroir = (o: number): number => SYMETRIQUES[o] ?? o;

const droite = (v: V3): V3 => [-v[0], v[1], v[2]];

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

/** Les dragons : deux pattes arrière, et des ailes à la place des bras. */
export const DRAGON: readonly Os[] = [
  { parent: -1, pivot: [0, 1.0, -0.1] },
  { parent: 0, pivot: [0, 1.1, 0.05] },
  { parent: 1, pivot: [0, 1.45, 0.5] },
  { parent: 1, pivot: [0.28, 1.5, 0.12] },
  { parent: 3, pivot: [1.05, 2.05, -0.05] },
  { parent: 4, pivot: [1.7, 2.3, 0.05] },
  { parent: 1, pivot: [-0.28, 1.5, 0.12] },
  { parent: 6, pivot: [-1.05, 2.05, -0.05] },
  { parent: 7, pivot: [-1.7, 2.3, 0.05] },
  { parent: 0, pivot: [0.28, 1.0, -0.15] },
  { parent: 9, pivot: [0.44, 0.52, 0.12] },
  { parent: 0, pivot: [-0.28, 1.0, -0.15] },
  { parent: 11, pivot: [-0.44, 0.52, 0.12] },
  { parent: 0, pivot: [0, 1.0, -0.55] },
  { parent: 2, pivot: [0, 2.12, 1.12] },
];

/** Les araignées : quatre pattes par côté, chacune d'un seul os. */
export const ARAIGNEE: readonly Os[] = [
  { parent: -1, pivot: [0, 0.7, 0] },
  { parent: 0, pivot: [0, 0.7, 0] },
  { parent: 1, pivot: [0, 0.7, 0.4] },
  { parent: 1, pivot: [0.22, 0.65, 0.35] },
  { parent: 1, pivot: [0.26, 0.65, 0.15] },
  { parent: 1, pivot: [0.26, 0.65, -0.05] },
  { parent: 1, pivot: [-0.22, 0.65, 0.35] },
  { parent: 1, pivot: [-0.26, 0.65, 0.15] },
  { parent: 1, pivot: [-0.26, 0.65, -0.05] },
  { parent: 1, pivot: [0.22, 0.65, -0.22] },
  { parent: 9, pivot: [0.22, 0.65, -0.22] },
  { parent: 1, pivot: [-0.22, 0.65, -0.22] },
  { parent: 11, pivot: [-0.22, 0.65, -0.22] },
  { parent: 0, pivot: [0, 0.7, -0.25] },
  { parent: 2, pivot: [0, 0.6, 0.6] },
];
