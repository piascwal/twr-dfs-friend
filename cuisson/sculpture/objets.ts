/* Les objets de la carte, sculptés : obélisques à capturer, tanières, coffres, plantes de pouvoir, autel des
   gardiens, emplacements à bâtir et gravats. */
import { BRONZE } from './teintes';
import { CLAIR, OMBRE, PIERRE } from './maconnerie';
import type { V3 } from './formes';
import { O } from './os';
import { Sculpture } from './sculpture';

const { PI, cos, sin } = Math;
const C = O.bassin;
const metal = { matiere: 'metal' as const, rigide: true };
const ROC = { matiere: 'pierre' as const, rigide: true };
const OS_CLAIR = 0xe9dcc0;

export function obelisque(): Sculpture {
  const s = new Sculpture();
  s.disque(C, [0, 0.16, 0], 1.5, 1.4, 0.18, OMBRE, ROC);
  s.disque(C, [0, 0.42, 0], 1.05, 0.95, 0.16, PIERRE, ROC);
  s.anneau(C, [0, 0.6, 0], 0.9, 0.07, BRONZE, metal);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2 + 0.5;
    const [x, z] = [sin(a), cos(a)];
    s.ruban(C, [[x * 0.95, 0.4, z * 0.95], [x * 0.85, 1.7, z * 0.85], [x * 0.35, 2.7, z * 0.35]], 0.26, 0.07, CLAIR, ROC); // prettier-ignore
  }
  s.cristal(O.flotte, [0, 2.35, 0], [0.42, 1.35, 0.42], 'equipe');
  s.anneau(O.flotte, [0, 2.3, 0], 0.75, 0.05, BRONZE, { ...metal, rot: [0.3, 0, 0.15] });
  return s;
}

export function taniere(): Sculpture {
  const s = new Sculpture();
  const o = { fond: 0.35, matiere: 'pierre' as const };
  const rocs: readonly [V3, V3][] = [
    [
      [0, 0.9, -0.5],
      [1.9, 1.5, 1.3],
    ],
    [
      [-1.3, 0.8, 0.3],
      [0.9, 1.25, 1.0],
    ],
    [
      [1.35, 0.7, 0.25],
      [0.85, 1.1, 1.0],
    ],
    [
      [0.2, 2.0, -0.4],
      [1.1, 0.8, 0.9],
    ],
  ];
  for (const [c, r] of rocs) s.boule(C, c, r, 0x5a5f6e, o);
  s.boule(C, [0, 0.85, 0.95], [0.8, 0.95, 0.75], 0x15131c, { mode: 'creuse' });
  s.boule(C, [0, 0.75, 0.45], [0.5, 0.55, 0.2], 0x8dff5a, { matiere: 'lueur' });
  for (const x of [-1, 1]) {
    s.ruban(C, [[x * 0.85, 0.2, 1.35], [x * 1.05, 1.5, 1.4], [x * 0.35, 2.45, 1.15]], 0.2, 0.04, OS_CLAIR, { rigide: true, matiere: 'laque' }); // prettier-ignore
    s.membre(C, [x * 1.9, 0, 1.0], [x * 1.95, 2.0, 1.0], 0.09, 0.07, 0x4a3022, ROC);
    s.boule(C, [x * 1.95, 2.15, 1.02], [0.24, 0.26, 0.26], OS_CLAIR, { rigide: true, matiere: 'laque' });
    s.boule(C, [x * 1.95 - 0.09, 2.17, 1.24], 0.055, 0x8dff5a, { matiere: 'lueur' });
    s.boule(C, [x * 1.95 + 0.09, 2.17, 1.24], 0.055, 0x8dff5a, { matiere: 'lueur' });
  }
  return s;
}

export function coffre(): Sculpture {
  const s = new Sculpture();
  s.bloc(C, [0, 0.32, 0], [0.62, 0.32, 0.4], 0.06, 0x5b2f20, { matiere: 'cuir' });
  s.disque(C, [0, 0.62, 0], 0.4, 0.4, 0.62, 0x7a3d26, { rot: [0, 0, PI / 2], matiere: 'cuir', rigide: true });
  for (const x of [-0.5, 0, 0.5]) {
    s.bloc(C, [x, 0.32, 0], [0.07, 0.34, 0.43], 0.03, BRONZE, metal);
    s.disque(C, [x, 0.62, 0], 0.43, 0.43, 0.07, BRONZE, { ...metal, rot: [0, 0, PI / 2] });
  }
  s.bloc(C, [0, 0.62, 0], [0.66, 0.035, 0.45], 0.02, 0xffd24a, { matiere: 'lueur' });
  s.cristal(C, [0, 0.62, 0.46], [0.13, 0.17, 0.09], 0x5fe0ff);
  s.cristal(O.flotte, [0, 1.45, 0], [0.14, 0.24, 0.14], 0xffd24a);
  return s;
}

const petale = (
  s: Sculpture,
  n: number,
  r: number,
  y: number,
  l: number,
  teinte: number,
  leve: number,
): void => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2;
    s.membre(
      C,
      [sin(a) * r * 0.3, y, cos(a) * r * 0.3],
      [sin(a) * r, y + leve, cos(a) * r],
      l * 0.5,
      l,
      teinte,
      { fond: 0.03 },
    );
  }
};

export function floraison(): Sculpture {
  const s = new Sculpture();
  petale(s, 6, 0.75, 0.08, 0.13, 0x2f6b4a, 0.12);
  s.membre(C, [0, 0, 0], [0, 0.75, 0], 0.09, 0.07, 0x3f8a5a, {});
  petale(s, 6, 0.42, 0.72, 0.13, 0xff6f9f, 0.3);
  s.boule(C, [0, 0.95, 0], 0.22, 0x7dffa0, { matiere: 'lueur' });
  return s;
}

export function phare(): Sculpture {
  const s = new Sculpture();
  petale(s, 5, 0.7, 0.08, 0.12, 0x3f6b3a, 0.1);
  s.ruban(C, [[0, 0, 0], [0.1, 0.6, 0], [0, 1.2, 0.05]], 0.08, 0.06, 0x4f8a3a); // prettier-ignore
  petale(s, 9, 0.48, 1.25, 0.09, 0xffc03a, 0.12);
  s.boule(C, [0, 1.36, 0], [0.24, 0.16, 0.24], 0xfff0a0, { matiere: 'lueur' });
  return s;
}

export function epineux(): Sculpture {
  const s = new Sculpture();
  petale(s, 5, 0.65, 0.06, 0.13, 0x5a3a55, 0.12);
  s.boule(C, [0, 0.5, 0], [0.42, 0.45, 0.42], 0x7a2f3a, { matiere: 'laque' });
  for (let i = 0; i < 16; i++) {
    const y = 1 - (2 * (i + 0.5)) / 16;
    const r = Math.sqrt(1 - y * y);
    const d: V3 = [cos(i * 2.4) * r, y, sin(i * 2.4) * r];
    s.membre(
      C,
      [d[0] * 0.36, 0.5 + d[1] * 0.38, d[2] * 0.36],
      [d[0] * 0.72, 0.5 + d[1] * 0.72, d[2] * 0.72],
      0.07,
      0.01,
      0xff7a3a,
      { matiere: 'lueur' },
    );
  }
  return s;
}

export function autel(): Sculpture {
  const s = new Sculpture();
  s.disque(C, [0, 0.12, 0], 2.7, 2.6, 0.16, OMBRE, ROC);
  s.disque(C, [0, 0.36, 0], 2.0, 1.9, 0.14, PIERRE, ROC);
  s.anneau(C, [0, 0.5, 0], 1.65, 0.06, 0x5fe0ff, { matiere: 'lueur' });
  s.anneau(C, [0, 0.5, 0], 0.9, 0.05, 0x5fe0ff, { matiere: 'lueur' });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    const [x, z] = [sin(a) * 2.35, cos(a) * 2.35];
    const h = 1.5 + (i % 2) * 0.7;
    s.bloc(C, [x, h / 2, z], [0.32, h / 2, 0.24], 0.09, CLAIR, { ...ROC, rot: [0.08, a, 0.06] });
    s.bloc(C, [x * 0.92, h * 0.62, z * 0.92], [0.09, 0.26, 0.1], 0.05, 0x5fe0ff, {
      rot: [0.08, a, 0.06],
      matiere: 'lueur',
    });
  }
  return s;
}

/** Emplacement libre : dalle gravée qui attend un bâtiment. */
export function emplacement(): Sculpture {
  const s = new Sculpture();
  s.disque(C, [0, 0.03, 0], 2.2, 2.12, 0.1, OMBRE, ROC);
  s.anneau(C, [0, 0.13, 0], 2.0, 0.045, BRONZE, metal);
  s.anneau(C, [0, 0.12, 0], 1.25, 0.04, 'equipe', { matiere: 'lueur' });
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i / 4) * PI * 2;
    s.bloc(C, [sin(a) * 1.95, 0.24, cos(a) * 1.95], [0.24, 0.24, 0.24], 0.06, CLAIR, {
      ...ROC,
      rot: [0, a, 0],
    });
    s.cristal(C, [sin(a) * 1.95, 0.62, cos(a) * 1.95], [0.1, 0.2, 0.1], 'equipe');
  }
  return s;
}

export function gravats(): Sculpture {
  const s = new Sculpture();
  s.boule(C, [0, 0, 0], [1.7, 0.42, 1.6], OMBRE, { matiere: 'pierre' });
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4;
    const r = 0.35 + (i / 13) * 1.45;
    const t = 0.22 + ((i * 7) % 5) * 0.055;
    s.bloc(C, [cos(a) * r, 0.42 - r * 0.15, sin(a) * r], [t * 1.3, t, t], 0.06, i % 3 ? PIERRE : CLAIR, {
      ...ROC,
      rot: [i, i * 1.7, i * 0.6],
    });
  }
  s.membre(C, [-0.5, 0.3, 0.2], [0.75, 1.15, -0.2], 0.09, 0.08, 0x4a3022, ROC);
  return s;
}

/** Pointes de cristal qui percent le sol (couleur donnée par la capacité). */
export function pic(): Sculpture {
  const s = new Sculpture();
  for (const [x, z, h, i] of [
    [0, 0, 1.25, 0],
    [0.32, 0.1, 0.8, -0.35],
    [-0.28, 0.14, 0.7, 0.4],
    [0.05, -0.3, 0.62, 0],
  ] as const)
    // prettier-ignore
    s.cristal(C, [x, h * 0.55, z], [0.2 + h * 0.06, h, 0.2 + h * 0.06], 'equipe', { rot: [z * 0.9, 0, i] });
  s.boule(C, [0, 0, 0], [0.55, 0.2, 0.5], OMBRE, ROC);
  return s;
}

export function roc(): Sculpture {
  const s = new Sculpture();
  s.bloc(C, [0, 0.35, 0], [0.42, 0.62, 0.36], 0.12, 0x6d6257, { ...ROC, rot: [0.3, 0.4, 0.15] });
  s.bloc(C, [0.4, 0.2, 0.1], [0.26, 0.4, 0.26], 0.09, 0x857868, { ...ROC, rot: [0.2, 1, -0.5] });
  s.bloc(C, [-0.36, 0.16, 0.12], [0.24, 0.34, 0.26], 0.09, 0x5c5249, { ...ROC, rot: [-0.2, 0.3, 0.6] });
  return s;
}

/** Fontaine de soin : un bassin rond, une vasque, un cristal d'eau vive ; éteinte quand elle est vide. */
function fontaineDe(pleine: boolean): Sculpture {
  const s = new Sculpture();
  const eau = pleine ? 0x0fa88c : 0x2f4650;
  const o = { matiere: (pleine ? 'lueur' : 'laque') as 'lueur' | 'laque' };
  s.disque(C, [0, 0.12, 0], 2.1, 1.95, 0.14, OMBRE, ROC);
  s.disque(C, [0, 0.38, 0], 1.5, 1.6, 0.3, CLAIR, {
    ...ROC,
    sans: { c: [0, 0.75, 0], r: [1.35, 0.5, 1.35] },
  });
  s.anneau(C, [0, 0.68, 0], 1.5, 0.12, PIERRE, ROC);
  s.anneau(C, [0, 0.8, 0], 1.5, 0.05, BRONZE, metal);
  s.disque(C, [0, 0.52, 0], 1.38, 1.38, 0.05, eau, o);
  s.disque(C, [0, 0.95, 0], 0.32, 0.22, 0.55, CLAIR, ROC);
  s.disque(C, [0, 1.55, 0], 0.3, 0.8, 0.14, PIERRE, ROC);
  s.anneau(C, [0, 1.68, 0], 0.76, 0.06, BRONZE, metal);
  s.disque(C, [0, 1.68, 0], 0.7, 0.7, 0.04, eau, o);
  if (pleine) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      const [x, z] = [sin(a), cos(a)];
      s.ruban(C, [[x * 0.74, 1.7, z * 0.74], [x * 0.98, 1.35, z * 0.98], [x * 1.08, 0.55, z * 1.08]], 0.08, 0.05, 0x35c9ad, o); // prettier-ignore
    }
    s.cristal(O.flotte, [0, 2.5, 0], [0.3, 0.62, 0.3], 0x2fe0b0);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + 0.78;
    s.disque(C, [sin(a) * 1.85, 0.45, cos(a) * 1.85], 0.22, 0.17, 0.35, PIERRE, ROC);
    s.boule(C, [sin(a) * 1.85, 0.92, cos(a) * 1.85], 0.17, pleine ? 0x25c890 : 0x59606f, o);
  }
  return s;
}
export const fontaine = (): Sculpture => fontaineDe(true);
export const fontaineVide = (): Sculpture => fontaineDe(false);
