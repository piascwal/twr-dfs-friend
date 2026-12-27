/* Les dragons : le grand dragon de braise qui règne sur la carte, et ses petits, couleur de givre. */
import type { V3 } from './formes';
import { O, osMiroir } from './os';
import { Sculpture } from './sculpture';

interface Robe {
  ecailles: number;
  ventre: number;
  /** Peau des ailes, cornes et griffes, feu intérieur. */
  aile: number;
  corne: number;
  feu: number;
  /** Cornes et crête plus longues chez l'adulte. */
  age: number;
}
const BRAISE: Robe = { ecailles: 0xa32a22, ventre: 0xe0a14a, aile: 0xc9471f, corne: 0x2b2430, feu: 0xffb02a, age: 1 }; // prettier-ignore
const GIVRE: Robe = { ecailles: 0x2f6f9e, ventre: 0xbfe3ea, aile: 0x69b9d6, corne: 0xe9f3f5, feu: 0x8ff4ff, age: 0.6 }; // prettier-ignore

function corps(s: Sculpture, r: Robe): void {
  const o = { fond: 0.12, matiere: 'cuir' as const };
  s.boule(O.bassin, [0, 1.0, -0.28], [0.36, 0.36, 0.52], r.ecailles, o);
  s.boule(O.torse, [0, 1.2, 0.2], [0.43, 0.45, 0.5], r.ecailles, o);
  s.ruban(O.tete, [[0, 1.4, 0.48], [0, 1.72, 0.78], [0, 2.05, 0.88], [0, 2.22, 0.98]], 0.29, 0.19, r.ecailles, o); // prettier-ignore
  s.ruban(O.traine, [[0, 0.98, -0.62], [0, 0.82, -1.12], [0.05, 0.76, -1.65], [0.16, 0.92, -2.1], [0.24, 1.2, -2.4]], 0.29, 0.05, r.ecailles, o); // prettier-ignore
  s.cristal(O.traine, [0.27, 1.32, -2.52], [0.2, 0.3, 0.07], r.feu, { rot: [-0.7, 0, -0.2] });
  // plaques claires du poitrail et de la gorge
  for (const [y, z, l] of [[0.86, 0.34, 0.27], [1.02, 0.53, 0.31], [1.22, 0.63, 0.3]] as const)
    s.boule(O.torse, [0, y, z], [l, 0.11, 0.13], r.ventre, { fond: 0.03, matiere: 'laque' }); // prettier-ignore
  for (const [y, z, l] of [[1.45, 0.76, 0.22], [1.63, 0.93, 0.18], [1.82, 1.02, 0.16], [1.99, 1.05, 0.14]] as const)
    s.boule(O.tete, [0, y, z], [l, 0.09, 0.09], r.ventre, { fond: 0.03, matiere: 'laque' }); // prettier-ignore
}

function crete(s: Sculpture, r: Robe): void {
  const dos: readonly [number, V3, number][] = [
    [O.tete, [0, 2.3, 0.74], 0.24],
    [O.tete, [0, 2.0, 0.62], 0.28],
    [O.tete, [0, 1.74, 0.42], 0.3],
    [O.torse, [0, 1.62, 0.1], 0.32],
    [O.bassin, [0, 1.42, -0.25], 0.3],
    [O.bassin, [0, 1.26, -0.6], 0.26],
    [O.traine, [0, 1.06, -0.98], 0.22],
    [O.traine, [0.02, 0.96, -1.38], 0.18],
    [O.traine, [0.07, 0.96, -1.76], 0.14],
  ];
  for (const [os, [x, y, z], h] of dos)
    s.membre(os, [x, y - 0.1, z], [x, y + h * (0.55 + r.age * 0.45), z - h * 0.75], 0.085, 0.008, r.corne, { rigide: true, matiere: 'laque' }); // prettier-ignore
}

function tete(s: Sculpture, r: Robe): void {
  const o = { fond: 0.07, matiere: 'cuir' as const };
  s.boule(O.tete, [0, 2.3, 1.1], [0.22, 0.19, 0.27], r.ecailles, o);
  s.boule(O.tete, [0, 2.24, 1.42], [0.145, 0.105, 0.26], r.ecailles, o);
  s.boule(O.tete, [0.07, 2.32, 1.6], [0.045, 0.035, 0.05], r.ecailles, { fond: 0.03, miroir: true });
  s.boule(O.flotte, [0, 2.06, 1.36], [0.12, 0.055, 0.28], r.ecailles, { matiere: 'cuir' });
  s.boule(O.flotte, [0, 2.12, 1.36], [0.085, 0.035, 0.22], r.feu, { matiere: 'lueur' });
  // arcade sourcilière fâchée au-dessus d'un œil de feu
  s.membre(O.tete, [0.1, 2.4, 1.33], [0.23, 2.5, 1.1], 0.055, 0.04, r.ecailles, { miroir: true, fond: 0.03 });
  s.boule(O.tete, [0.165, 2.36, 1.24], [0.045, 0.04, 0.065], r.feu, { miroir: true, matiere: 'lueur', rigide: true }); // prettier-ignore
  for (const z of [1.32, 1.45, 1.57])
    s.membre(O.tete, [0.1, 2.18, z], [0.1, 2.06, z + 0.02], 0.026, 0.004, 0xf6ecd2, { miroir: true, rigide: true }); // prettier-ignore
  const l = 0.4 + r.age * 0.6;
  s.ruban(O.tete, [[0.13, 2.42, 0.98], [0.24, 2.42 + 0.22 * l, 0.98 - 0.32 * l], [0.27, 2.42 + 0.3 * l, 0.98 - 0.72 * l], [0.2, 2.42 + 0.52 * l, 0.98 - 1.0 * l]], 0.085, 0.012, r.corne, { miroir: true, rigide: true, matiere: 'laque' }); // prettier-ignore
  s.membre(O.tete, [0.19, 2.24, 0.98], [0.42, 2.26, 0.72], 0.05, 0.008, r.corne, { miroir: true, rigide: true, matiere: 'laque' }); // prettier-ignore
}

function pattes(s: Sculpture, r: Robe): void {
  const o = { fond: 0.08, matiere: 'cuir' as const, miroir: true };
  s.membre(O.cuisseG, [0.28, 0.98, -0.18], [0.44, 0.54, 0.12], 0.27, 0.15, r.ecailles, o);
  s.membre(O.molletG, [0.44, 0.54, 0.12], [0.42, 0.14, -0.1], 0.13, 0.1, r.ecailles, o);
  s.boule(O.molletG, [0.42, 0.09, 0.04], [0.14, 0.085, 0.22], r.ecailles, o);
  for (const dx of [-0.09, 0, 0.09])
    s.membre(O.molletG, [0.42 + dx, 0.09, 0.2], [0.42 + dx * 1.5, 0.03, 0.4], 0.045, 0.008, r.corne, { miroir: true, rigide: true, matiere: 'laque' }); // prettier-ignore
}

/** L'aile : un bras, un avant-bras, puis quatre doigts entre lesquels la peau est tendue. */
function ailes(s: Sculpture, r: Robe): void {
  const epaule: V3 = [0.28, 1.5, 0.12];
  const coude: V3 = [1.05, 2.05, -0.05];
  const poignet: V3 = [1.7, 2.3, 0.05];
  const flanc: V3 = [0.3, 1.2, -0.5];
  const doigts: readonly V3[] = [
    [2.95, 2.4, -0.42],
    [2.55, 2.1, -1.1],
    [1.85, 1.85, -1.42],
    [1.05, 1.6, -1.25],
  ];
  const o = { miroir: true, fond: 0.03, matiere: 'cuir' as const };
  s.membre(O.brasG, epaule, coude, 0.15, 0.1, r.ecailles, o);
  s.membre(O.avantG, coude, poignet, 0.1, 0.075, r.ecailles, o);
  s.membre(O.avantG, poignet, [1.78, 2.6, 0.2], 0.05, 0.008, r.corne, { ...o, rigide: true });
  const peau = { miroir: true, matiere: 'tissu' as const, fond: 0.02 };
  const [d0, d1, d2, d3] = doigts as [V3, V3, V3, V3];
  s.peau(O.brasG, epaule, coude, d3, 0.028, r.aile, peau);
  s.peau(O.brasG, epaule, d3, flanc, 0.028, r.aile, peau);
  s.peau(O.avantG, coude, poignet, d2, 0.028, r.aile, peau);
  s.peau(O.avantG, coude, d2, d3, 0.028, r.aile, peau);
  s.peau(O.mainG, poignet, d0, d1, 0.028, r.aile, peau);
  s.peau(O.mainG, poignet, d1, d2, 0.028, r.aile, peau);
  for (const [os, de, a] of [
    [O.mainG, poignet, d0],
    [O.mainG, poignet, d1],
    [O.avantG, poignet, d2],
    [O.avantG, coude, d3],
  ] as const)
    s.membre(os, de, a, 0.058, 0.022, r.ecailles, { miroir: true, matiere: 'cuir' });
}

function dragonDe(r: Robe): Sculpture {
  const s = new Sculpture(osMiroir);
  corps(s, r);
  ailes(s, r);
  pattes(s, r);
  tete(s, r);
  crete(s, r);
  return s;
}
export const dragon = (): Sculpture => dragonDe(BRAISE);
export const dragonnet = (): Sculpture => dragonDe(GIVRE);
