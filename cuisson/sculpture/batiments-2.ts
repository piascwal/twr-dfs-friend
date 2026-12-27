/* La suite des bâtiments : ceux qui tirent, ceux de la magie, et le piédestal de la statue du héros. */
import { C, coeur, contreforts, metal, OMBRE, PIERRE, porte, roc, ronde, socle } from './maconnerie';
import { assise, fleche, pignon, prestige, STYLES, type Niveau } from './niveaux';
import { O } from './os';
import { Sculpture } from './sculpture';
import { BRONZE } from './teintes';

const { PI } = Math;

/** Vigie : du mirador de bois à la haute tour de cristal. */
export function vigie(n: Niveau): Sculpture {
  const s = new Sculpture();
  const t = STYLES[n];
  const h = 1.5 + n * 0.62;
  const e = 0.62 + n * 0.07;
  assise(s, n, 1.2 + n * 0.13);
  if (n === 1) {
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        s.membre(C, [x * 0.85, 0, z * 0.85], [x * 0.55, 2.2, z * 0.55], 0.1, 0.09, t.bord, roc);
    for (const y of [0.9, 1.6]) s.bloc(C, [0, y, 0], [0.75, 0.06, 0.75], 0.03, t.mur, roc);
    s.bloc(C, [0, 2.25, 0], [0.95, 0.1, 0.95], 0.04, t.clair, roc);
    s.bloc(C, [0, 2.55, 0.9], [0.9, 0.25, 0.06], 0.04, t.mur, roc);
    for (const x of [-1, 1]) for (const z of [-1, 1]) s.membre(C, [x * 0.8, 2.2, z * 0.8], [x * 0.8, 3.3, z * 0.8], 0.07, 0.07, t.bord, roc); // prettier-ignore
    fleche(s, 1, [0, 3.2, 0], 1.35, 0.9);
    s.cristal(O.flotte, [0, 4.55, 0], [0.24, 0.42, 0.24], 'equipe');
    return s;
  }
  s.disque(C, [0, 0.3 + h / 2, 0], e, e * 0.72, h / 2, t.mur, roc);
  const vitrail = (x: number, z: number, a: number): void =>
    void s.bloc(C, [x, 0.3 + h * 0.62, z], [0.12, 0.42, 0.16], 0.08, 'equipe', {
      rot: [0, a, 0],
      matiere: 'lueur',
    });
  ronde(4, e * 0.78, vitrail);
  if (n > 2) s.anneau(C, [0, 0.3 + h * 0.38, 0], e * 0.92, 0.09, t.bord, t.cercle);
  s.disque(C, [0, 0.45 + h, 0], e * 0.8, e * 1.25, 0.26, t.sombre, roc);
  s.anneau(C, [0, 0.7 + h, 0], e * 1.22, 0.1, t.bord, t.cercle);
  const creneau = (x: number, z: number, a: number): void =>
    void s.bloc(C, [x, 0.9 + h, z], [0.17, 0.2, 0.12], 0.04, t.clair, { ...roc, rot: [0, a, 0] });
  ronde(6, e * 1.12, creneau);
  coeur(s, 1.0 + h, 0.24 + n * 0.055, 0.42 + n * 0.1);
  if (n > 2) contreforts(s, 4, e * 1.3, 0.7 + n * 0.25, 0.2 + n * 0.012, PI / 4);
  if (n > 3) {
    const banniere = (x: number, z: number, a: number): void =>
      void s.bloc(C, [x, h * 0.8, z], [0.27, 0.72, 0.04], 0.03, 'equipe', { rot: [0, a, 0] });
    ronde(4, e * 0.96, banniere, PI / 4);
  }
  if (n > 4) {
    s.anneau(O.flotte, [0, h * 0.62, 0], e * 1.75, 0.055, t.bord, metal);
    ronde(6, e * 1.75, (x, z) => void s.cristal(O.flotte, [x, h * 0.62, z], [0.13, 0.36, 0.13], 'equipe'));
  }
  return s;
}

/** Portail des arcanes : deux pierres levées, puis une arche, puis un anneau où tourne l'énergie. */
export function portail(n: Niveau): Sculpture {
  const s = new Sculpture();
  const t = STYLES[n];
  assise(s, n, 1.35 + n * 0.12);
  if (n === 1) {
    for (const x of [-0.85, 0.85]) s.bloc(C, [x, 1.05, 0], [0.26, 1.05, 0.24], 0.12, 0x8d8272, { ...roc, rot: [0, 0, x * -0.1] }); // prettier-ignore
    s.bloc(C, [0, 1.1, 0], [0.5, 0.8, 0.05], 0.05, 'equipe', { matiere: 'lueur' });
    s.membre(C, [-1.1, 2.2, 0], [1.1, 2.2, 0], 0.16, 0.16, t.mur, roc);
    return s;
  }
  const r = 0.82 + n * 0.15;
  const y = 0.55 + r;
  const dresse = { rot: [PI / 2, 0, 0] as [number, number, number] };
  s.anneau(C, [0, y, 0], r, 0.16 + n * 0.03, t.mur, { ...roc, ...dresse });
  s.disque(C, [0, y, 0], r * 0.84, r * 0.84, 0.05, 'equipe', { ...dresse, matiere: 'lueur' });
  if (n > 2) s.anneau(C, [0, y, 0], r * 0.86, 0.08, t.bord, { ...t.cercle, ...dresse });
  const rune = (x: number, z: number, a: number): void =>
    void s.cristal(C, [x, y + z, 0], [0.13, 0.3 + n * 0.03, 0.2], 'equipe', { rot: [0, 0, -a] });
  if (n > 2) ronde(6, r, rune, PI / 6);
  for (const x of [-1, 1]) {
    s.membre(C, [x * r * 1.15, 0.3, 0], [x * r * 0.95, y * 0.95, 0], 0.3, 0.2, t.clair, roc);
    if (n > 3) s.ruban(C, [[x * r * 1.05, 1.4, 0], [x * r * 1.5, y + 0.4, 0], [x * r * 1.15, y + r + 0.7, 0]], 0.19, 0.03, t.bord, metal); // prettier-ignore
    if (n > 3) s.cristal(C, [x * 1.5, 1.1, 0.95], [0.22, 0.75, 0.22], 'equipe');
  }
  s.cristal(O.flotte, [0, y + r + 0.65, 0], [0.12 + n * 0.035, 0.25 + n * 0.06, 0.12 + n * 0.035], 'equipe');
  if (n > 4) {
    s.anneau(C, [0, y, 0], r * 1.4, 0.07, t.bord, { ...metal, ...dresse });
    ronde(
      8,
      r * 1.4,
      (x, z, a) => void s.cristal(C, [x, y + z, 0], [0.12, 0.34, 0.12], 'equipe', { rot: [0, 0, -a] }),
    );
  }
  return s;
}

/** Observatoire : une longue-vue sur une estrade, puis un dôme d'étoiles et sa sphère armillaire. */
export function observatoire(n: Niveau): Sculpture {
  const s = new Sculpture();
  const t = STYLES[n];
  const r = 0.85 + n * 0.14;
  const h = [0, 0.9, 1.5, 1.7, 2.3, 2.7][n] ?? 1.7;
  assise(s, n, 1.9 + n * 0.14);
  s.disque(C, [0, 0.25 + h / 2, 0], r * 1.12, r * 0.98, h / 2, t.mur, roc);
  s.anneau(C, [0, 0.3 + h, 0], r * 1.02, 0.12, t.bord, t.cercle);
  const y = 0.3 + h;
  if (n < 3) {
    // la longue-vue pointée vers le ciel
    if (n === 2) s.boule(C, [0, y, 0], [r * 0.9, r * 0.6, r * 0.9], t.toit, t.peau);
    const b = y + (n === 2 ? 0.95 : 0.8);
    s.membre(C, [0, y, 0], [0, b + 0.2, 0], 0.14, 0.09, t.sombre, roc);
    s.membre(C, [-0.7, b - 0.35, -0.15], [0.35, b + 0.55, 0.1], 0.13, 0.17, BRONZE, metal);
    s.membre(C, [0.35, b + 0.55, 0.1], [0.95, b + 1.05, 0.25], 0.22, 0.26, BRONZE, metal);
    s.boule(C, [0.99, b + 1.09, 0.26], 0.22, 'equipe', { matiere: 'lueur' });
    if (n === 2) porte(s, r * 1.02, 0.4, 0.9, 'equipe');
    return s;
  }
  const vitrail = (x: number, z: number, a: number): void =>
    void s.bloc(C, [x, 0.3 + h * 0.55, z], [0.17, 0.48, 0.16], 0.12, 'equipe', {
      rot: [0, a, 0],
      matiere: 'lueur',
    });
  ronde(6, r * 1.06, vitrail, PI / 6);
  s.boule(C, [0, y, 0], [r * 0.96, r * 0.8, r * 0.96], n > 4 ? 0x3f4fb0 : 0x34406e, { matiere: 'laque', rigide: true }); // prettier-ignore
  porte(s, r * 1.06, 0.42, 1.0, 'equipe');
  const a = 0.45 + n * 0.17;
  const c = y + r * 0.8 + a + 0.2;
  s.membre(C, [0, y + r * 0.7, 0], [0, c - a, 0], 0.2, 0.1, t.bord, metal);
  const cercles = [[0.4, 0.2, 1], [1.5, 0.5, 0.82], [0.9, 1.2, 1.2], [2.2, 0.9, 1.42]].slice(0, n - 1); // prettier-ignore
  for (const [x = 0, z = 0, g = 1] of cercles)
    s.anneau(O.flotte, [0, c, 0], a * g, 0.06, t.bord, { ...metal, rot: [x, 0, z] });
  s.boule(O.flotte, [0, c, 0], 0.2 + n * 0.05, 'equipe', { matiere: 'lueur' });
  s.boule(O.flotte, [a, c + 0.1, 0.2], 0.14, 0xffd24a, { matiere: 'lueur' });
  prestige(s, n, 2.2 + (n - 4) * 0.15, 0.4 + h);
  return s;
}

/** Hauteur du dessus du piédestal, où se dresse la statue (à recopier dans src/monde/vignettes.ts). */
const DESSUS = [0, 1.0, 1.3, 1.75, 2.2, 2.7];

/** Piédestal de la statue du héros. */
export function piedestal(n: Niveau): Sculpture {
  const s = new Sculpture();
  const t = STYLES[n];
  const h = DESSUS[n] ?? 1.7;
  assise(s, n, 1.75 + n * 0.15);
  s.disque(C, [0, h / 2 + 0.1, 0], 1.0 + n * 0.12, 0.92 + n * 0.08, h / 2 - 0.1, t.clair, roc);
  s.disque(C, [0, h - 0.1, 0], 0.98 + n * 0.08, 0.98 + n * 0.08, 0.12, t.sombre, roc);
  s.anneau(C, [0, h - 0.18, 0], 1.0 + n * 0.08, 0.09, t.bord, t.cercle);
  const plaque = (x: number, z: number, a: number): void =>
    void s.bloc(C, [x, h * 0.55, z], [0.34, h * 0.2, 0.08], 0.05, 'equipe', {
      rot: [0, a, 0],
      matiere: 'lueur',
    });
  ronde(4, 1.0 + n * 0.1, plaque);
  const flambeau = (x: number, z: number): void => {
    s.disque(C, [x, 0.65, z], 0.2, 0.3, 0.32 + n * 0.05, t.sombre, roc);
    if (n > 2) s.cristal(C, [x, 1.05 + n * 0.12, z], [0.17, 0.3 + n * 0.08, 0.17], 'equipe');
    else s.boule(C, [x, 1.05, z], [0.24, 0.3, 0.24], 0xff9a2f, { matiere: 'lueur' });
  };
  ronde(4, 1.5 + n * 0.12, flambeau, PI / 4);
  if (n > 3) contreforts(s, 6, 1.75 + n * 0.12, 1.4 + n * 0.3, 0.22, PI / 6);
  if (n > 4) s.anneau(O.flotte, [0, h + 0.9, 0], 1.75, 0.07, t.bord, metal);
  return s;
}

/** Tour d'avenue : fût cerclé, couronne de griffes et cristal qui tire. */
export function tour(): Sculpture {
  const s = new Sculpture();
  const h = 4.3;
  const e = 1.15;
  socle(s, 1.5, 0.45);
  contreforts(s, 4, e * 1.15, 1.7, e * 0.26, PI / 4);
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
  coeur(s, 1.05 + h, 0.44, 0.78);
  ronde(
    4,
    e * 0.98,
    (x, z, a) => void s.bloc(C, [x, h * 0.78, z], [0.26, 0.62, 0.04], 0.03, 'equipe', { rot: [0, a, 0] }),
    PI / 4,
  );
  return s;
}

/** Maison du village : elle s'embellit avec l'âge de la base (2 à 4). */
export function maison(age: 2 | 3 | 4): Sculpture {
  const s = new Sculpture();
  const n = age as Niveau;
  const t = STYLES[n];
  const g = 0.75 + age * 0.09;
  s.disque(C, [0, 0.05, 0], 1.5 * g, 1.35 * g, 0.09, t.sombre, roc);
  s.bloc(C, [0, 0.72 * g, 0], [0.95 * g, 0.7 * g, 0.75 * g], 0.07, t.mur, roc);
  for (const x of [-0.93, 0.93]) for (const z of [-0.73, 0.73]) s.membre(C, [x * g, 0, z * g], [x * g, 1.4 * g, z * g], 0.09, 0.09, t.clair, roc); // prettier-ignore
  pignon(s, n, 1.36 * g, 1.1 * g, 0.98 * g, 0.75 * g);
  s.bloc(C, [0, 0.52 * g, 0.76 * g], [0.24 * g, 0.44 * g, 0.05], 0.05, 0x4a2f1c, roc);
  for (const x of [-0.58, 0.58]) s.bloc(C, [x * g, 0.8 * g, 0.76 * g], [0.15, 0.19, 0.05], 0.04, 0xffcf6a, { matiere: 'lueur' }); // prettier-ignore
  s.bloc(C, [0.55 * g, 2.0 * g, -0.3 * g], [0.17, 0.5, 0.17], 0.04, t.clair, roc);
  if (age > 2) {
    s.disque(C, [-1.15 * g, 0.95 * g, -0.35], 0.5 * g, 0.44 * g, 0.95 * g, t.mur, roc);
    fleche(s, n, [-1.15 * g, 1.9 * g, -0.35], 0.62 * g, 1.1 * g);
  }
  return s;
}
