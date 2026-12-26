/* Les bâtiments d'une base, sculptés : pierre sombre, bronze et cristaux de l'équipe. Chacun a une
   silhouette propre, et trois paliers qui le grandissent (niveaux 1, 2-3 et 4-5). L'os « traîne » porte les
   étendards, l'os « flotte » ce qui tourne au-dessus. */
import { BRONZE } from './armures';
import type { V3 } from './formes';
import { O } from './os';
import { Sculpture, type Teinte } from './sculpture';

export type Palier = 0 | 1 | 2;

export const PIERRE = 0x747d90;
export const CLAIR = 0x9aa3b4;
export const OMBRE = 0x434b5e;
const { PI, cos, sin } = Math;
const C = O.bassin;

const metal = { matiere: 'metal' as const, rigide: true };
const roc = { matiere: 'pierre' as const, rigide: true };

/** Tour d'horizon : appelle `f` en `n` points d'un cercle. */
function ronde(n: number, r: number, f: (x: number, z: number, a: number) => void, depart = 0): void {
  for (let i = 0; i < n; i++) {
    const a = depart + (i / n) * PI * 2;
    f(sin(a) * r, cos(a) * r, a);
  }
}

/** Soubassement à marches, cerclé de bronze. */
function socle(s: Sculpture, r: number, h = 0.45): void {
  s.disque(C, [0, h * 0.3, 0], r * 1.12, r * 1.06, h * 0.32, OMBRE, roc);
  s.disque(C, [0, h * 0.8, 0], r, r * 0.96, h * 0.35, PIERRE, roc);
  s.anneau(C, [0, h * 1.12, 0], r * 0.93, 0.07, BRONZE, metal);
}

/** Étendard vertical à la couleur de l'équipe, accroché à une hampe. */
function etendard(s: Sculpture, x: number, z: number, haut: number, a: number, l = 0.36, t = 1.5): void {
  s.membre(C, [x, 0.3, z], [x, haut + 0.35, z], 0.06, 0.05, 0x3b2b22, roc);
  s.boule(C, [x, haut + 0.45, z], 0.12, BRONZE, metal);
  const [dx, dz] = [sin(a) * 0.1, cos(a) * 0.1];
  s.bloc(C, [x + dx, haut + 0.1, z + dz], [l + 0.08, 0.05, 0.05], 0.03, BRONZE, { ...metal, rot: [0, a, 0] });
  s.bloc(C, [x + dx, haut - t / 2, z + dz], [l, t / 2, 0.045], 0.03, 'equipe', { rot: [0, a, 0] });
  s.boule(C, [x + dx * 1.4, haut - t * 0.45, z + dz * 1.4], [l * 0.45, l * 0.6, 0.06], BRONZE, {
    rot: [0, a, 0],
    ...metal,
  });
}

/** Contreforts : piliers penchés coiffés de bronze. */
function contreforts(s: Sculpture, n: number, r: number, h: number, e: number, depart = 0): void {
  ronde(
    n,
    r,
    (x, z, a) => {
      s.membre(C, [x * 1.12, 0.2, z * 1.12], [x * 0.94, h, z * 0.94], e * 1.25, e * 0.85, CLAIR, roc);
      s.boule(C, [x * 0.94, h + e * 0.3, z * 0.94], [e * 1.05, e * 0.8, e * 1.05], BRONZE, metal);
      s.cristal(C, [x * 0.94, h + e * 1.8, z * 0.94], [e * 0.45, e * 1.3, e * 0.45], 'equipe', {
        rot: [0, a, 0],
      });
    },
    depart,
  );
}

/** Porte voûtée qui luit, tournée vers +z. */
function porte(s: Sculpture, z: number, l: number, h: number, lueur: Teinte): void {
  s.bloc(C, [0, h / 2 + 0.3, z], [l + 0.22, h / 2 + 0.22, 0.28], 0.16, CLAIR, roc);
  s.bloc(C, [0, h / 2 + 0.28, z + 0.2], [l, h / 2, 0.16], 0.14, 0x1a1d28, { mode: 'peint' });
  s.bloc(C, [0, h / 2 + 0.2, z + 0.22], [l * 0.62, h / 2 - 0.12, 0.1], 0.1, lueur, { matiere: 'lueur' });
  s.boule(C, [0, h + 0.58, z + 0.1], [0.24, 0.24, 0.24], BRONZE, metal);
}

/** Cristal géant qui tourne au-dessus, entre des griffes de bronze. */
function coeur(s: Sculpture, y: number, r: number, h: number): void {
  s.cristal(O.flotte, [0, y + h, 0], [r, h, r], 'equipe');
  s.anneau(O.flotte, [0, y + h, 0], r * 1.75, r * 0.11, BRONZE, { ...metal, rot: [0.35, 0, 0.2] });
  ronde(
    4,
    r * 1.35,
    (x, z) => {
      s.ruban(C, [[x * 0.8, y - h * 0.35, z * 0.8], [x * 1.45, y + h * 0.35, z * 1.45], [x * 1.1, y + h * 0.95, z * 1.1]], r * 0.24, r * 0.06, BRONZE, metal); // prettier-ignore
    },
    PI / 4,
  );
}

/** Citadelle : le cœur de la base. */
export function citadelle(p: Palier): Sculpture {
  const s = new Sculpture();
  const h = 3 + p * 0.75;
  socle(s, 3.5, 0.6);
  s.disque(C, [0, 1.5, 0], 2.6, 2.2, 1.1, PIERRE, roc);
  s.anneau(C, [0, 2.6, 0], 2.2, 0.13, BRONZE, metal);
  s.disque(C, [0, 2.4 + h / 2, 0], 1.75, 1.15, h / 2, CLAIR, roc);
  s.anneau(C, [0, 2.2 + h * 0.62, 0], 1.42, 0.09, BRONZE, metal);
  s.disque(C, [0, 2.45 + h, 0], 1.3, 1.6, 0.24, OMBRE, roc);
  s.anneau(C, [0, 2.65 + h, 0], 1.55, 0.1, BRONZE, metal);
  ronde(
    8,
    1.5,
    (x, z, a) =>
      void s.bloc(C, [x, 2.95 + h, z], [0.24, 0.24, 0.16], 0.05, PIERRE, { ...roc, rot: [0, a, 0] }),
  );
  ronde(
    6,
    1.36,
    (x, z, a) =>
      void s.bloc(C, [x, 2.3 + h * 0.36, z], [0.13, 0.48, 0.2], 0.08, 'equipe', {
        rot: [0, a, 0],
        matiere: 'lueur',
      }),
    PI / 6,
  );
  porte(s, 2.45, 0.62, 1.7, 'equipe');
  contreforts(s, 4, 2.85, 2.6 + p * 0.55, 0.42, PI / 4);
  for (const x of [-1.35, 1.35]) etendard(s, x, 2.75, 3.1, 0, 0.36, 1.7);
  if (p > 0) contreforts(s, 4, 2.6, 3.2 + p * 0.4, 0.26, 0);
  if (p > 1)
    ronde(
      4,
      2.1,
      (x, z) => {
        s.ruban(C, [[x, 3, z], [x * 1.35, 4.6, z * 1.35], [x * 1.1, 6.2, z * 1.1]], 0.3, 0.05, BRONZE, metal); // prettier-ignore
      },
      PI / 4,
    );
  coeur(s, 3.4 + h, 0.55 + p * 0.1, 0.95 + p * 0.2);
  return s;
}

/** Forge : foyer de lave, cheminée et marteau géant. */
export function forge(p: Palier): Sculpture {
  const s = new Sculpture();
  socle(s, 2.3);
  s.bloc(C, [0, 1.15, -0.2], [1.55, 0.95, 1.25], 0.22, PIERRE, roc);
  s.bloc(C, [0, 2.05, -0.2], [1.75, 0.2, 1.45], 0.12, OMBRE, roc);
  s.bloc(C, [0, 2.4, -0.2], [1.2, 0.3, 1.0], 0.16, 'equipe', { matiere: 'laque' });
  porte(s, 1.0, 0.7, 1.15, 0xff7a1f);
  const h = 3.1 + p * 0.5;
  s.disque(C, [-0.95, h / 2 + 0.6, -0.75], 0.6, 0.38, h / 2, CLAIR, roc);
  s.anneau(C, [-0.95, h + 0.6, -0.75], 0.42, 0.1, BRONZE, metal);
  s.boule(C, [-0.95, h + 0.68, -0.75], [0.3, 0.18, 0.3], 0xff7a1f, { matiere: 'lueur' });
  if (p > 0) {
    s.disque(C, [0.4, 2.1 + p * 0.2, -0.95], 0.46, 0.3, 1.2, CLAIR, roc);
    s.boule(C, [0.4, 3.35 + p * 0.2, -0.95], [0.24, 0.16, 0.24], 0xff7a1f, { matiere: 'lueur' });
  }
  // enclume et marteau
  s.bloc(C, [1.45, 0.72, 1.15], [0.24, 0.3, 0.2], 0.06, 0x2a2f3d, metal);
  s.bloc(C, [1.45, 1.08, 1.15], [0.5, 0.13, 0.26], 0.06, 0x59637a, metal);
  s.membre(C, [0.9, 2.55, 0.15], [1.75, 3.55 + p * 0.3, 0.2], 0.09, 0.1, 0x4a3022, roc);
  s.bloc(C, [1.82, 3.62 + p * 0.3, 0.2], [0.52, 0.32, 0.34], 0.07, 0x59637a, { ...metal, rot: [0, 0, 0.87] });
  s.bloc(C, [1.82, 3.62 + p * 0.3, 0.2], [0.12, 0.35, 0.37], 0.03, BRONZE, { ...metal, rot: [0, 0, 0.87] });
  if (p > 1) contreforts(s, 4, 2.05, 2.1, 0.26, PI / 4);
  return s;
}

/** Trésor : une rotonde d'or, ses coffres et ses piles de pièces. */
export function tresor(p: Palier): Sculpture {
  const s = new Sculpture();
  const or = 0xe3ad45;
  socle(s, 2.3);
  s.disque(C, [0, 1.05, 0], 1.35, 1.3, 0.8, OMBRE, roc);
  ronde(
    8,
    1.62,
    (x, z) => {
      s.membre(C, [x, 0.5, z], [x, 1.95, z], 0.17, 0.14, CLAIR, roc);
      s.boule(C, [x, 1.95, z], [0.21, 0.1, 0.21], BRONZE, metal);
    },
    PI / 8,
  );
  s.disque(C, [0, 2.12, 0], 1.9, 1.85, 0.16, PIERRE, roc);
  s.boule(C, [0, 2.2, 0], [1.55, 1.05 + p * 0.2, 1.55], or, {
    ...metal,
    sans: { c: [0, 1.1, 0], r: [2, 1.05, 2], bloc: true },
  });
  ronde(
    8,
    1.2,
    (x, z) =>
      void s.membre(
        C,
        [x * 1.28, 2.3, z * 1.28],
        [x * 0.1, 3.27 + p * 0.2, z * 0.1],
        0.07,
        0.06,
        0x7a4a1c,
        metal,
      ),
  );
  porte(s, 1.35, 0.5, 1.05, 0xffd24a);
  const tas: V3[] = [[1.5, 0.55, 1.35], [-1.5, 0.55, 1.35], [1.05, 0.5, 1.75]]; // prettier-ignore
  for (const [x, y, z] of tas.slice(0, p + 1)) {
    s.boule(C, [x, y, z], [0.5, 0.36, 0.44], or, metal);
    for (let i = 0; i < 5; i++)
      s.disque(
        C,
        [x + sin(i * 2.4) * 0.3, y + 0.26 + (i % 2) * 0.08, z + cos(i * 2.4) * 0.26],
        0.15,
        0.15,
        0.035,
        0xffd76a,
        { ...metal, rot: [0.4 * i, 0, 0.5] },
      );
  }
  s.disque(O.flotte, [0, 4.05 + p * 0.3, 0], 0.5, 0.5, 0.09, 0xffd24a, { rot: [PI / 2, 0, 0], ...metal });
  s.cristal(O.flotte, [0, 4.05 + p * 0.3, 0], [0.2, 0.28, 0.16], 'equipe');
  if (p > 1) ronde(4, 1.95, (x, z, a) => etendard(s, x, z, 2.7, a, 0.24, 1.1), PI / 4);
  return s;
}

/** Salle d'armes : halle massive, deux boucliers et des lames croisées. */
export function halle(p: Palier): Sculpture {
  const s = new Sculpture();
  socle(s, 2.3);
  s.bloc(C, [0, 1.2, -0.1], [1.75, 0.95, 1.3], 0.16, PIERRE, roc);
  for (const [y, l] of [
    [2.2, 1.95],
    [2.6, 1.5],
    [3.0, 1.0],
  ] as const)
    // prettier-ignore
    s.bloc(C, [0, y, -0.1], [l, 0.24, 1.5 - (2 - l) * 0.35], 0.12, y > 2.8 ? 'equipe' : OMBRE, y > 2.8 ? { matiere: 'laque' } : roc);
  s.bloc(C, [0, 3.3, -0.1], [0.75, 0.1, 1.15], 0.06, BRONZE, metal);
  porte(s, 1.18, 0.62, 1.25, 'equipe');
  for (const x of [-1.32, 1.32]) {
    s.disque(C, [x, 1.4, 1.26], 0.44, 0.44, 0.09, 'equipe', {
      rot: [PI / 2, 0, 0],
      matiere: 'laque',
      rigide: true,
    });
    s.anneau(C, [x, 1.4, 1.3], 0.44, 0.07, BRONZE, { ...metal, rot: [PI / 2, 0, 0] });
    s.boule(C, [x, 1.4, 1.36], 0.13, BRONZE, metal);
    s.membre(C, [x * 0.75, 2.75, 1.35], [x * -0.45, 4.35 + p * 0.25, 1.35], 0.11, 0.02, 0xc8d0de, metal);
    s.membre(C, [x * 1.0, 2.75, 1.35], [x * 0.55, 2.98, 1.35], 0.07, 0.07, BRONZE, metal);
  }
  if (p > 0) for (const x of [-1.9, 1.9]) etendard(s, x, 1.45, 2.8, 0, 0.3, 1.3);
  if (p > 1) contreforts(s, 4, 2.1, 2.6, 0.28, PI / 4);
  return s;
}

/** Portail des arcanes : un anneau dressé où tourne l'énergie. */
export function portail(p: Palier): Sculpture {
  const s = new Sculpture();
  const r = 1.2 + p * 0.12;
  socle(s, 1.65);
  const y = 0.9 + r;
  s.anneau(C, [0, y, 0], r, 0.24, PIERRE, { ...roc, rot: [PI / 2, 0, 0] });
  s.anneau(C, [0, y, 0], r * 0.86, 0.075, BRONZE, { ...metal, rot: [PI / 2, 0, 0] });
  s.disque(C, [0, y, 0], r * 0.82, r * 0.82, 0.05, 'equipe', { rot: [PI / 2, 0, 0], matiere: 'lueur' });
  ronde(
    6,
    r,
    (x, z, a) => void s.cristal(C, [x, y + z, 0], [0.13, 0.34, 0.2], 'equipe', { rot: [0, 0, -a] }),
    PI / 6,
  );
  for (const x of [-1, 1]) {
    s.membre(C, [x * 1.35, 0.4, 0], [x * 1.1, 1.7, 0], 0.32, 0.2, CLAIR, roc);
    if (p > 0) s.ruban(C, [[x * 1.3, 1.4, 0], [x * 1.75, 2.4, 0], [x * 1.45, 3.4 + p * 0.2, 0]], 0.17, 0.03, BRONZE, metal); // prettier-ignore
  }
  s.cristal(O.flotte, [0, y + r + 0.75, 0], [0.22, 0.42, 0.22], 'equipe');
  return s;
}

/** Observatoire : une sphère armillaire au-dessus d'un dôme d'étoiles. */
export function observatoire(p: Palier): Sculpture {
  const s = new Sculpture();
  socle(s, 2.3);
  s.disque(C, [0, 1.3, 0], 1.6, 1.35, 1.05, PIERRE, roc);
  ronde(
    6,
    1.5,
    (x, z, a) =>
      void s.bloc(C, [x, 1.35, z], [0.17, 0.5, 0.16], 0.12, 'equipe', { rot: [0, a, 0], matiere: 'lueur' }),
    PI / 6,
  );
  s.anneau(C, [0, 2.32, 0], 1.4, 0.13, BRONZE, metal);
  s.boule(C, [0, 2.3, 0], [1.3, 1.0, 1.3], 0x34406e, { matiere: 'laque', rigide: true });
  porte(s, 1.45, 0.42, 1.0, 'equipe');
  const y = 4.15 + p * 0.25;
  const r = 0.85 + p * 0.14;
  s.membre(C, [0, 3.1, 0], [0, y - r - 0.1, 0], 0.2, 0.1, BRONZE, metal);
  s.anneau(O.flotte, [0, y, 0], r, 0.065, BRONZE, { ...metal, rot: [0.4, 0, 0.2] });
  s.anneau(O.flotte, [0, y, 0], r * 0.82, 0.055, BRONZE, { ...metal, rot: [1.5, 0, 0.5] });
  if (p > 0) s.anneau(O.flotte, [0, y, 0], r * 1.2, 0.06, BRONZE, { ...metal, rot: [0.9, 0, 1.2] });
  s.boule(O.flotte, [0, y, 0], 0.36, 'equipe', { matiere: 'lueur' });
  s.boule(O.flotte, [r, y + 0.1, 0.2], 0.14, 0xffd24a, { matiere: 'lueur' });
  if (p > 1) contreforts(s, 4, 1.95, 2.3, 0.26, PI / 4);
  return s;
}

/** Tour de défense : fût cerclé, couronne de griffes et cristal qui tire. `grande` : tour d'avenue. */
export function tour(p: Palier, grande: boolean): Sculpture {
  const s = new Sculpture();
  const h = grande ? 4.3 : 2.7 + p * 0.45;
  const e = grande ? 1.15 : 0.85;
  socle(s, 1.5, 0.45);
  contreforts(s, 4, e * 1.15, grande ? 1.7 : 1.2, e * 0.26, PI / 4);
  s.disque(C, [0, 0.4 + h / 2, 0], e, e * 0.62, h / 2, PIERRE, roc);
  s.anneau(C, [0, 0.4 + h * 0.4, 0], e * 0.86, 0.09, BRONZE, metal);
  ronde(
    4,
    e * 0.76,
    (x, z, a) =>
      void s.bloc(C, [x, 0.4 + h * 0.66, z], [0.11, h * 0.14, 0.16], 0.08, 'equipe', {
        rot: [0, a, 0],
        matiere: 'lueur',
      }),
  );
  s.disque(C, [0, 0.55 + h, 0], e * 0.7, e * 1.12, 0.26, OMBRE, roc);
  s.anneau(C, [0, 0.8 + h, 0], e * 1.08, 0.1, BRONZE, metal);
  coeur(s, 1.05 + h, grande ? 0.44 : 0.32 + p * 0.05, grande ? 0.78 : 0.55 + p * 0.1);
  if (grande || p > 1)
    ronde(
      4,
      e * 0.98,
      (x, z, a) => void s.bloc(C, [x, h * 0.78, z], [0.26, 0.62, 0.04], 0.03, 'equipe', { rot: [0, a, 0] }),
      PI / 4,
    );
  return s;
}

/** Piédestal de la statue du héros. */
export function piedestal(p: Palier): Sculpture {
  const s = new Sculpture();
  socle(s, 2.2);
  s.disque(C, [0, 0.95, 0], 1.45, 1.25, 0.55, CLAIR, roc);
  s.anneau(C, [0, 1.5, 0], 1.22, 0.1, BRONZE, metal);
  s.disque(C, [0, 1.62, 0], 1.12, 1.05, 0.14, OMBRE, roc);
  ronde(
    4,
    1.36,
    (x, z, a) =>
      void s.bloc(C, [x, 0.98, z], [0.34, 0.3, 0.08], 0.05, 'equipe', { rot: [0, a, 0], matiere: 'lueur' }),
  );
  ronde(
    4,
    1.85,
    (x, z) => {
      s.disque(C, [x, 0.75, z], 0.22, 0.32, 0.3, OMBRE, roc);
      s.cristal(C, [x, 1.3 + p * 0.12, z], [0.18, 0.42 + p * 0.12, 0.18], 'equipe');
    },
    PI / 4,
  );
  return s;
}
