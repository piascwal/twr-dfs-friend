/* Pièces d'équipement partagées : épaulières, brassards, jambières, ceinture, cape. Bronze, pierre sombre et
   cristaux d'énergie ; le tissu prend la couleur de l'équipe. */
import type { V3 } from './formes';
import { O, REPERES } from './os';
import type { Sculpture, Teinte } from './sculpture';

export const BRONZE = 0xc99a4b;
export const NUIT = 0x2b3142;

export interface Alliage {
  plaque: number;
  bord: number;
  cristal: number;
}

const { COUDE, POIGNET } = REPERES;
const entre = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export function brassards(s: Sculpture, a: Alliage, taille = 1, cotes: 'deux' | 'gauche' = 'deux'): void {
  const o = { miroir: cotes === 'deux', matiere: 'metal' as const, rigide: true };
  const haut = entre(COUDE, POIGNET, 0.22);
  const bas = entre(COUDE, POIGNET, 0.92);
  s.membre(O.avantG, haut, bas, 0.09 * taille, 0.066 * taille, a.plaque, o);
  s.membre(O.avantG, haut, entre(haut, bas, 0.05), 0.101 * taille, 0.1 * taille, a.bord, o);
  s.membre(O.avantG, bas, entre(bas, haut, 0.06), 0.076 * taille, 0.076 * taille, a.bord, o);
}

export function ceinture(s: Sculpture, a: Alliage, cuir = 0x4a3022): void {
  s.anneau(O.bassin, [0, 1.015, 0], 0.158, 0.027, cuir, { plat: 0.018, matiere: 'cuir' });
  s.disque(O.bassin, [0, 1.01, 0.165], 0.052, 0.052, 0.02, a.bord, {
    rot: [Math.PI / 2, 0, 0],
    matiere: 'metal',
  });
  s.boule(O.bassin, [0, 1.01, 0.188], 0.026, a.cristal, { matiere: 'lueur' });
}

/** Cape courte ou longue, dans le dos ; elle vole avec l'os de traîne. */
export function cape(s: Sculpture, teinte: Teinte, bas = 0.45, largeur = 0.26): void {
  const o = { fond: 0.05 };
  s.membre(O.torse, [-0.2, 1.46, -0.08], [0.2, 1.46, -0.08], 0.05, 0.05, teinte, { fond: 0.02 });
  for (let i = -4; i <= 4; i++) {
    const l = (i / 4) * largeur;
    const pli = i % 2 ? 0.02 : -0.012;
    s.membre(
      O.traine,
      [l * 0.7, 1.43, -0.15 + pli * 0.4],
      [l, bas, -0.3 + pli + Math.abs(l) * 0.2],
      0.036,
      0.034,
      teinte,
      o,
    );
  }
}

/** Jupe ou pans de manteau : un évasement autour du bassin. */
export function jupe(s: Sculpture, teinte: Teinte, bas: number, evase: number, os: number = O.bassin): void {
  const milieu = (1.02 + bas) / 2;
  s.disque(os, [0, milieu, 0], evase, 0.165, (1.02 - bas) / 2, teinte, {
    fond: 0.01,
    sans: { c: [0, bas - 0.03, 0], r: [evase - 0.025, 0.16, evase - 0.025] },
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const [x, z] = [Math.cos(a), Math.sin(a)];
    s.membre(
      os,
      [x * 0.15, 0.98, z * 0.15],
      [x * (evase + 0.004), bas + 0.012, z * (evase + 0.004)],
      0.012,
      0.024,
      teinte,
      { fond: 0.03 },
    );
  }
}
