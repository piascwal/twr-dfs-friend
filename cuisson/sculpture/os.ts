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
