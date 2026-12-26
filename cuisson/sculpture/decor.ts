/* Le petit patrimoine de la carte : ponts, lanternes, clôtures, ruines, campements, chargements oubliés.
   Rien ici ne compte pour la partie : c'est ce qui fait que le monde a l'air habité. */
import { BRONZE } from './teintes';
import type { V3 } from './formes';
import { C, CLAIR, metal, OMBRE, PIERRE, roc, ronde } from './maconnerie';
import { O } from './os';
import { Sculpture } from './sculpture';

const BOIS = 0x7a4f30;
const SOMBRE = 0x4a2f20;
const BLOND = 0xa87646;
const TOILE = 0xd9c49a;
const MOUSSE = 0x5f7d3c;
const FLAMME = 0xffa53a;
const bois = { matiere: 'tissu' as const, rigide: true };
const lueur = { matiere: 'lueur' as const, rigide: true };
const { PI, cos, sin } = Math;

/** Pont de pierre, dans le sens de z : tablier pavé, parapets, piles et quatre bornes allumées. */
export function pont(): Sculpture {
  const s = new Sculpture();
  s.bloc(C, [0, -0.24, 0], [2.95, 0.2, 5], 0.06, PIERRE, roc);
  for (let i = 0; i < 13; i++)
    for (let k = 0; k < 4; k++) {
      const x = -2.1 + k * 1.4 + (i % 2 ? 0.18 : -0.18);
      s.bloc(C, [x, -0.05, -4.5 + i * 0.75], [0.62, 0.05, 0.32], 0.04, (i * 3 + k * 5) % 4 ? CLAIR : 0x8a8f9c, roc); // prettier-ignore
    }
  for (const x of [-1, 1]) {
    for (let i = 0; i < 9; i++)
      s.bloc(C, [x * 2.95, 0.3, -4.2 + i * 1.05], [0.2, 0.34, 0.49], 0.07, i % 3 === 1 ? PIERRE : CLAIR, roc);
    s.bloc(C, [x * 2.95, 0.72, 0], [0.27, 0.1, 4.75], 0.06, OMBRE, roc);
    s.boule(C, [x * 2.98, 0.76, -1.8], [0.3, 0.12, 0.9], MOUSSE, { fond: 0.05 });
    for (const z of [-1, 1]) {
      s.bloc(C, [x * 2.95, 0.5, z * 4.95], [0.38, 0.9, 0.38], 0.08, PIERRE, roc);
      s.bloc(C, [x * 2.95, 1.45, z * 4.95], [0.46, 0.1, 0.46], 0.05, OMBRE, roc);
      s.boule(C, [x * 2.95, 1.8, z * 4.95], [0.22, 0.28, 0.22], FLAMME, lueur);
      s.anneau(C, [x * 2.95, 1.62, z * 4.95], 0.24, 0.05, BRONZE, metal);
    }
    s.bloc(C, [x * 1.7, -1, 0], [0.7, 0.7, 1.1], 0.2, OMBRE, roc);
  }
  return s;
}

/** Lanterne de chemin, sur un poteau de bois tordu. */
export function lanterne(): Sculpture {
  const s = new Sculpture();
  s.ruban(C, [[0, -0.2, 0], [0.05, 1.1, 0], [-0.02, 2.1, 0], [0.18, 2.55, 0], [0.55, 2.6, 0]], 0.11, 0.06, BOIS, bois); // prettier-ignore
  for (const [x, z, t] of [
    [0.2, 0.1, 0.2],
    [-0.2, 0.05, 0.17],
    [0, -0.2, 0.18],
  ] as const)
    // prettier-ignore
    s.bloc(C, [x, 0.06, z], [t, t * 0.8, t], 0.07, PIERRE, { ...roc, rot: [x, z * 9, x] });
  s.anneau(C, [0.03, 1.2, 0], 0.12, 0.035, SOMBRE, bois);
  s.membre(O.traine, [0.55, 2.6, 0], [0.55, 2.32, 0], 0.025, 0.025, OMBRE, metal);
  s.disque(O.traine, [0.55, 2.24, 0], 0.24, 0.08, 0.07, 0x3a3f4c, metal);
  s.disque(O.traine, [0.55, 1.98, 0], 0.13, 0.17, 0.19, FLAMME, lueur);
  s.disque(O.traine, [0.55, 1.76, 0], 0.17, 0.2, 0.05, 0x3a3f4c, metal);
  for (let i = 0; i < 4; i++) {
    const [x, z] = [0.55 + cos(i * PI / 2) * 0.17, sin(i * PI / 2) * 0.17]; // prettier-ignore
    s.membre(O.traine, [x, 1.78, z], [x, 2.2, z], 0.025, 0.025, 0x3a3f4c, metal);
  }
  return s;
}

/** Travée de clôture rustique, longue de deux mètres. */
export function cloture(): Sculpture {
  const s = new Sculpture();
  s.membre(C, [-0.95, -0.2, 0], [-0.98, 0.95, 0.04], 0.1, 0.085, BOIS, bois);
  s.membre(C, [0.1, -0.2, 0], [0.06, 0.88, -0.03], 0.095, 0.08, SOMBRE, bois);
  s.membre(C, [-1.1, 0.68, 0.1], [1.12, 0.74, 0.08], 0.062, 0.055, BLOND, bois);
  s.membre(C, [-1.05, 0.36, 0.1], [1.05, 0.3, 0.09], 0.06, 0.066, BOIS, bois);
  s.anneau(C, [-0.98, 0.7, 0.04], 0.1, 0.03, TOILE, { ...bois, rot: [0.3, 0, 0] });
  return s;
}

function tonneau(s: Sculpture, [x, y, z]: V3, r: number, h: number): void {
  s.disque(C, [x, y + h * 0.5, z], r * 0.86, r, h * 0.27, BOIS, bois);
  s.disque(C, [x, y + h * 1.02, z], r, r * 0.86, h * 0.27, BOIS, bois);
  s.disque(C, [x, y + h * 1.29, z], r * 0.74, r * 0.74, 0.02, BLOND, bois);
  for (const k of [0.36, 0.76, 1.16]) s.anneau(C, [x, y + h * k, z], r * (k === 0.76 ? 1 : 0.94), 0.035, 0x5a606e, metal); // prettier-ignore
}

function caisse(s: Sculpture, [x, y, z]: V3, d: number, a: number): void {
  const o = { ...bois, rot: [0, a, 0] as V3 };
  s.bloc(C, [x, y + d, z], [d, d, d], 0.03, BLOND, o);
  for (const k of [-1, 1]) {
    s.bloc(C, [x, y + d + k * d * 0.84, z], [d * 1.07, d * 0.16, d * 1.07], 0.02, BOIS, o);
    s.bloc(C, [x + cos(a) * k * d * 0.86, y + d, z - sin(a) * k * d * 0.86], [d * 0.16, d, d * 1.06], 0.02, BOIS, o); // prettier-ignore
  }
}

export function chargement(): Sculpture {
  const s = new Sculpture();
  caisse(s, [-0.45, 0, 0.05], 0.4, 0.25);
  caisse(s, [-0.4, 0.8, 0], 0.28, 0.75);
  tonneau(s, [0.42, 0, -0.1], 0.36, 0.72);
  s.boule(C, [0.25, 0.24, 0.62], [0.33, 0.28, 0.28], TOILE, { fond: 0.03 });
  s.boule(C, [0.27, 0.5, 0.6], [0.12, 0.09, 0.11], TOILE, { fond: 0.05 });
  s.anneau(C, [0.27, 0.46, 0.6], 0.1, 0.03, SOMBRE, bois);
  return s;
}

/** Colonne d'un temple oublié, brisée et moussue. */
export function colonne(): Sculpture {
  const s = new Sculpture();
  s.bloc(C, [0, 0.14, 0], [0.62, 0.2, 0.62], 0.05, PIERRE, roc);
  s.anneau(C, [0, 0.4, 0], 0.42, 0.09, CLAIR, roc);
  for (let i = 0; i < 4; i++)
    s.disque(C, [i % 2 ? 0.02 : -0.02, 0.68 + i * 0.52, 0], 0.42 - i * 0.008, 0.415 - i * 0.008, 0.25, i % 2 ? CLAIR : 0xaab0bd, { ...roc, rot: [0, i, i === 3 ? 0.05 : 0] }); // prettier-ignore
  s.boule(C, [0.42, 2.62, 0.1], [0.5, 0.5, 0.7], OMBRE, { mode: 'creuse', rot: [0, 0, 0.6] });
  s.ruban(C, [[0.4, 0.1, 0.2], [0.3, 0.9, 0.36], [-0.12, 1.5, 0.42], [-0.35, 2.2, 0.22]], 0.06, 0.04, MOUSSE, { fond: 0.03 }); // prettier-ignore
  s.boule(C, [-0.1, 0.38, 0.46], [0.36, 0.14, 0.2], MOUSSE, { fond: 0.06 });
  s.bloc(C, [1.05, 0.16, 0.35], [0.3, 0.22, 0.26], 0.07, CLAIR, { ...roc, rot: [0.3, 0.6, 0.35] });
  s.bloc(C, [0.85, 0.1, -0.5], [0.18, 0.14, 0.16], 0.05, PIERRE, { ...roc, rot: [0.1, 0.2, 0.5] });
  return s;
}

/** Arche en ruine envahie de lierre. */
export function arche(): Sculpture {
  const s = new Sculpture();
  for (const x of [-1, 1])
    for (let i = 0; i < (x < 0 ? 5 : 4); i++)
      s.bloc(C, [x * 1.35, 0.3 + i * 0.56, 0], [0.42 - (i % 2) * 0.05, 0.29, 0.4], 0.07, i % 2 ? PIERRE : CLAIR, { ...roc, rot: [0, i * 0.06 * x, 0] }); // prettier-ignore
  for (let i = 0; i < 5; i++) {
    const a = PI - 0.25 - i * 0.44;
    s.bloc(C, [cos(a) * 1.35, 2.72 + sin(a) * 1.05, 0], [0.3, 0.36, 0.38], 0.06, i % 2 ? CLAIR : PIERRE, { ...roc, rot: [0, 0, a - PI / 2] }); // prettier-ignore
  }
  s.cristal(C, [-0.05, 3.62, 0.36], [0.13, 0.24, 0.1], 0x5fe0ff);
  s.ruban(C, [[-1.6, 0, 0.35], [-1.25, 1.2, 0.46], [-1.5, 2.3, 0.42], [-0.9, 3.35, 0.4], [-0.2, 3.8, 0.3]], 0.1, 0.05, MOUSSE, { fond: 0.04 }); // prettier-ignore
  for (const [x, y, z] of [
    [-1.55, 0.35, 0.42],
    [-1.3, 0.85, 0.46],
    [-1.12, 1.3, 0.48],
    [-1.45, 1.75, 0.46],
    [-1.4, 2.35, 0.44],
    [-1.3, 2.8, 0.42],
    [-0.95, 3.2, 0.42],
    [-0.6, 3.6, 0.38],
  ] as const)
    // prettier-ignore
    s.boule(C, [x, y, z], [0.24, 0.15, 0.12], y % 0.6 > 0.3 ? 0x7a9a45 : MOUSSE, { fond: 0.04 });
  s.bloc(C, [1.1, 0.2, 0.95], [0.4, 0.28, 0.32], 0.08, CLAIR, { ...roc, rot: [0.25, 0.5, 0.3] });
  s.bloc(C, [0.35, 0.14, 0.8], [0.24, 0.18, 0.22], 0.06, PIERRE, { ...roc, rot: [0.1, 0.9, 0.2] });
  return s;
}

/** Tente de campement. */
export function tente(): Sculpture {
  const s = new Sculpture();
  const pan = 0.72;
  for (const x of [-1, 1]) {
    s.bloc(C, [x * 0.62, 0.86, 0], [0.05, 1.08, 1.3], 0.04, TOILE, { rot: [0, 0, x * pan] });
    for (const z of [-0.8, 0, 0.8])
      s.bloc(C, [x * 0.655, 0.87, z], [0.045, 1.08, 0.16], 0.03, 0x9c3f38, { rot: [0, 0, x * pan] });
    s.membre(C, [x * 1.45, 0, 1.32], [-x * 0.18, 1.92, 1.3], 0.055, 0.045, SOMBRE, bois);
    s.membre(C, [x * 1.45, 0, -1.32], [-x * 0.18, 1.92, -1.3], 0.055, 0.045, SOMBRE, bois);
    s.membre(C, [x * 1.4, 0.05, 0], [x * 1.95, 0.05, 0.1], 0.04, 0.05, SOMBRE, bois);
  }
  s.membre(C, [0, 1.72, -1.5], [0, 1.72, 1.5], 0.06, 0.06, BOIS, bois);
  s.boule(C, [0.2, 0.12, 0.6], [0.45, 0.13, 0.7], 0x4f6ea0, { fond: 0.02 });
  s.boule(C, [0.2, 0.24, 0.1], [0.28, 0.1, 0.16], 0xe6dcc6, { fond: 0.02 });
  return s;
}

/** Feu de camp : pierres, bûches, flammes et marmite. */
export function foyer(): Sculpture {
  const s = new Sculpture();
  ronde(9, 0.62, (x, z, a) =>
    s.bloc(C, [x, 0.1, z], [0.17, 0.14, 0.14], 0.06, a > 3 ? PIERRE : OMBRE, { ...roc, rot: [0.1, a, 0.1] }),
  );
  ronde(4, 0.34, (x, z) => s.membre(C, [x * 1.2, 0.08, z * 1.2], [-x * 0.25, 0.5, -z * 0.25], 0.075, 0.06, SOMBRE, bois), 0.4); // prettier-ignore
  s.ruban(
    O.traine,
    [
      [0, 0.1, 0],
      [0.04, 0.5, 0.02],
      [-0.04, 0.95, 0],
    ],
    0.24,
    0.02,
    FLAMME,
    lueur,
  );
  s.ruban(
    O.traine,
    [
      [0.16, 0.1, 0.1],
      [0.2, 0.45, 0.1],
      [0.15, 0.7, 0.1],
    ],
    0.13,
    0.02,
    0xff6a2a,
    lueur,
  );
  s.membre(C, [1.35, 0.17, -0.6], [1.15, 0.19, 0.75], 0.2, 0.18, BOIS, bois);
  s.disque(C, [1.13, 0.19, 0.93], 0.15, 0.15, 0.015, BLOND, { ...bois, rot: [PI / 2, 0, 0.15] });
  return s;
}

/** Tronc abattu, sa souche et sa hache. */
export function souche(): Sculpture {
  const s = new Sculpture();
  s.disque(C, [0, 0.28, 0], 0.55, 0.42, 0.34, SOMBRE, { ...bois, fond: 0.05 });
  ronde(5, 0.6, (x, z) => s.membre(C, [x * 0.6, 0.2, z * 0.6], [x * 1.35, -0.05, z * 1.35], 0.17, 0.06, SOMBRE, { fond: 0.08 })); // prettier-ignore
  s.disque(C, [0, 0.625, 0], 0.37, 0.36, 0.02, BLOND, bois);
  s.anneau(C, [0, 0.64, 0], 0.2, 0.02, BOIS, bois);
  s.membre(C, [0.12, 0.72, 0], [0.75, 1.15, 0.1], 0.045, 0.05, BLOND, bois);
  s.bloc(C, [0.08, 0.72, 0], [0.2, 0.13, 0.045], 0.03, 0xaab4c4, { ...metal, rot: [0, 0, 0.55] });
  s.boule(C, [-0.35, 0.3, 0.3], [0.24, 0.12, 0.2], MOUSSE, { fond: 0.06 });
  return s;
}

/** Vestige de bataille : épée plantée et bouclier. */
export function vestige(): Sculpture {
  const s = new Sculpture();
  s.boule(C, [0, -0.05, 0], [0.5, 0.18, 0.42], 0x6a5136, { fond: 0.05 });
  s.bloc(C, [0, 0.62, 0], [0.1, 0.68, 0.045], 0.03, 0xb4c0d2, { ...metal, rot: [0.12, 0.3, 0.16] });
  s.bloc(C, [-0.2, 1.28, 0.14], [0.27, 0.045, 0.05], 0.03, BRONZE, { ...metal, rot: [0.12, 0.3, 0.16] });
  s.membre(C, [-0.2, 1.3, 0.15], [-0.26, 1.58, 0.19], 0.04, 0.04, 0x5b2b22, bois);
  s.boule(C, [-0.27, 1.62, 0.19], 0.065, BRONZE, metal);
  s.boule(C, [0.42, 0.32, 0.18], [0.42, 0.46, 0.09], 0x7d4636, { ...bois, rot: [-0.55, 0.3, 0.2] });
  s.anneau(C, [0.42, 0.32, 0.18], 0.41, 0.045, 0x8d97a8, { ...metal, rot: [PI / 2 - 0.55, 0.3, 0.2] });
  s.boule(C, [0.44, 0.37, 0.27], 0.12, BRONZE, metal);
  return s;
}

/** Fanion d'équipe au bord des avenues de la base. */
export function fanion(): Sculpture {
  const s = new Sculpture();
  s.disque(C, [0, 0.12, 0], 0.42, 0.34, 0.16, PIERRE, roc);
  s.membre(C, [0, 0.2, 0], [0, 3.5, 0], 0.075, 0.055, SOMBRE, bois);
  s.cristal(C, [0, 3.75, 0], [0.12, 0.26, 0.12], 'equipe');
  s.anneau(C, [0, 3.42, 0], 0.1, 0.045, BRONZE, metal);
  s.membre(C, [-0.1, 3.2, 0], [0.95, 3.2, 0], 0.04, 0.035, BRONZE, metal);
  s.bloc(O.traine, [0.48, 2.45, 0], [0.4, 0.72, 0.035], 0.03, 'equipe', {});
  s.cristal(O.traine, [0.48, 1.72, 0], [0.4, 0.34, 0.036], 'equipe', { matiere: 'tissu' });
  s.anneau(O.traine, [0.48, 2.5, 0], 0.2, 0.035, BRONZE, { ...metal, rot: [PI / 2, 0, 0] });
  return s;
}

/** Vasque de feu qui entoure les places. */
export function vasque(): Sculpture {
  const s = new Sculpture();
  s.disque(C, [0, 0.14, 0], 0.6, 0.52, 0.2, OMBRE, roc);
  s.disque(C, [0, 0.75, 0], 0.3, 0.24, 0.45, CLAIR, roc);
  s.disque(C, [0, 1.34, 0], 0.28, 0.62, 0.17, PIERRE, roc);
  s.anneau(C, [0, 1.48, 0], 0.58, 0.06, BRONZE, metal);
  s.ruban(
    O.traine,
    [
      [0, 1.4, 0],
      [0.05, 1.85, 0],
      [-0.03, 2.4, 0],
    ],
    0.36,
    0.03,
    FLAMME,
    lueur,
  );
  ronde(3, 0.27, (x, z) => s.ruban(O.traine, [[x, 1.42, z], [x * 1.25, 1.75, z * 1.25], [x, 2.02, z]], 0.15, 0.02, 0xff6a2a, lueur)); // prettier-ignore
  return s;
}

/** Grand soleil de pierre et de bronze au milieu de la carte, à fleur de sol. */
export function rosace(): Sculpture {
  const s = new Sculpture();
  s.disque(C, [0, 0, 0], 5.6, 5.5, 0.09, OMBRE, roc);
  s.disque(C, [0, 0.03, 0], 5.1, 5.05, 0.09, 0x868fa2, roc);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2;
    const [r, l] = i % 2 ? [2.9, 0.75] : [3.2, 1.3];
    s.bloc(C, [sin(a) * r, 0.09, cos(a) * r], [i % 2 ? 0.17 : 0.3, 0.06, l], 0.03, i % 2 ? 0x54607a : 0xb98a45, { ...(i % 2 ? roc : metal), rot: [0, a, 0] }); // prettier-ignore
  }
  s.disque(C, [0, 0.05, 0], 1.75, 1.7, 0.1, 0x54607a, roc);
  for (const r of [1.75, 4.75]) s.anneau(C, [0, 0.12, 0], r, 0.06, BRONZE, { ...metal, plat: 0.03 });
  s.anneau(C, [0, 0.14, 0], 1.1, 0.05, 0x5fe0ff, { ...lueur, plat: 0.02 });
  return s;
}

/** Nénuphars à la surface de l'eau. */
export function nenuphars(): Sculpture {
  const s = new Sculpture();
  for (const [x, z, r] of [
    [0, 0, 0.42],
    [0.72, 0.25, 0.3],
    [-0.45, 0.6, 0.26],
    [0.2, -0.65, 0.33],
  ] as const)
    // prettier-ignore
    s.disque(O.traine, [x, 0, z], r, r * 0.97, 0.025, r > 0.31 ? 0x4f8a48 : 0x6ba256, {
      sans: { c: [x + r * 0.8, 0, z], r: [r * 0.55, 0.1, r * 0.13] },
    });
  ronde(6, 0.12, (x, z) => s.membre(O.traine, [x * 0.4, 0.05, z * 0.4], [x * 1.3, 0.17, z * 1.3], 0.05, 0.03, 0xffb3d1, { fond: 0.02 })); // prettier-ignore
  s.boule(O.traine, [0, 0.13, 0], 0.055, 0xffe07a, lueur);
  return s;
}
