/* L'araignée des cristaux : ventre bombé marqué de runes, huit pattes, yeux violets. */
import type { V3 } from './formes';
import { O, osMiroir } from './os';
import { Sculpture } from './sculpture';

const NOIR = 0x2c2838;
const VIOLET = 0xc07bff;
const CLAIR = 0x5a4c78;

/** Os de chaque patte gauche, de l'avant vers l'arrière, sa racine, son genou et son pied. */
const PATTES: readonly (readonly [number, V3, V3, V3])[] = [
  [O.brasG, [0.22, 0.65, 0.35], [0.72, 1.22, 0.82], [0.98, 0.04, 1.3]],
  [O.avantG, [0.26, 0.65, 0.15], [0.95, 1.28, 0.32], [1.42, 0.04, 0.5]],
  [O.mainG, [0.26, 0.65, -0.05], [0.95, 1.28, -0.25], [1.42, 0.04, -0.45]],
  [O.cuisseG, [0.22, 0.65, -0.22], [0.75, 1.3, -0.75], [1.05, 0.04, -1.35]],
];

export function araignee(): Sculpture {
  const s = new Sculpture(osMiroir);
  const o = { fond: 0.07, matiere: 'laque' as const };
  s.boule(O.torse, [0, 0.68, 0.12], [0.33, 0.25, 0.38], NOIR, o);
  s.boule(O.traine, [0, 0.92, -0.68], [0.52, 0.48, 0.62], NOIR, o);
  s.boule(O.tete, [0, 0.7, 0.5], [0.24, 0.2, 0.22], NOIR, o);
  for (const [x, y, z, r] of [
    [0.08, 0.79, 0.68, 0.055],
    [0.19, 0.78, 0.6, 0.042],
    [0.06, 0.68, 0.72, 0.034],
  ] as const)
    s.boule(O.tete, [x, y, z], r, VIOLET, { miroir: true, matiere: 'lueur', rigide: true });
  s.ruban(O.flotte, [[0.09, 0.6, 0.66], [0.15, 0.45, 0.82], [0.07, 0.3, 0.82]], 0.065, 0.01, 0xe9dcc0, { miroir: true, rigide: true, matiere: 'laque' }); // prettier-ignore
  // runes et éclats de cristal sur le dos
  for (const [y, z, l] of [
    [1.38, -0.55, 0.13],
    [1.32, -0.85, 0.16],
    [1.12, -1.13, 0.12],
  ] as const)
    // prettier-ignore
    s.boule(O.traine, [0, y, z], [l, 0.09, 0.07], VIOLET, { mode: 'peint', matiere: 'lueur' });
  for (const [x, y, z, h] of [
    [0.24, 1.36, -0.62, 0.26],
    [0.36, 1.18, -0.9, 0.2],
    [0.18, 1.3, -1.0, 0.18],
  ] as const)
    s.cristal(O.traine, [x, y, z], [0.07, h, 0.07], VIOLET, { miroir: true, rot: [-0.4, 0, -x * 1.8] });
  for (const [os, a, genou, pied] of PATTES) {
    s.membre(os, a, genou, 0.1, 0.075, NOIR, { ...o, miroir: true });
    s.membre(os, genou, pied, 0.075, 0.018, CLAIR, { ...o, miroir: true });
    s.boule(os, genou, 0.1, CLAIR, { ...o, miroir: true });
  }
  return s;
}
