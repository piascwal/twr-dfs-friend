/* Les bâtiments d'une base, sculptés. Chacun garde son emblème à tous les niveaux (marteau et braises, pièce
   d'or, boucliers et lames) ; sa matière, sa taille et ses ailes disent son niveau (niveaux.ts). L'os « flotte »
   porte ce qui tourne au-dessus. */
import type { V3 } from './formes';
import { C, coeur, contreforts, etendard, metal, porte, roc, ronde } from './maconnerie';
import { assise, fleche, pignon, prestige, STYLES, tourelle, type Niveau } from './niveaux';
import { O } from './os';
import { Sculpture } from './sculpture';

const { PI, cos, sin } = Math;
const BRAISE = 0xff7a1f;
const ACIER = 0x59637a;
const OR = 0xffc23c;

/** Citadelle, un visage par âge : fort de rondins, donjon de pierre, forteresse, palais de légende. */
export function citadelle(age: Niveau): Sculpture {
  const s = new Sculpture();
  if (age === 1) return fort(s);
  const n = (age === 4 ? 5 : age + (age === 3 ? 1 : 0)) as Niveau;
  const t = STYLES[n];
  const r = [0, 0, 3.2, 3.7, 4.1][age] ?? 3.2;
  const h = [0, 0, 3.1, 4.5, 5.8][age] ?? 3;
  assise(s, n, r);
  s.disque(C, [0, 1.5, 0], r * 0.76, r * 0.66, 1.15, t.mur, roc);
  s.anneau(C, [0, 2.65, 0], r * 0.66, 0.13, t.bord, t.cercle);
  s.disque(C, [0, 2.5 + h / 2, 0], r * 0.5, r * 0.36, h / 2, t.clair, roc);
  s.anneau(C, [0, 2.4 + h * 0.6, 0], r * 0.44, 0.1, t.bord, t.cercle);
  s.disque(C, [0, 2.6 + h, 0], r * 0.38, r * 0.48, 0.26, t.sombre, roc);
  s.anneau(C, [0, 2.84 + h, 0], r * 0.47, 0.1, t.bord, t.cercle);
  const creneau = (x: number, z: number, a: number): void =>
    void s.bloc(C, [x, 3.1 + h, z], [0.24, 0.26, 0.17], 0.05, t.mur, { ...roc, rot: [0, a, 0] });
  ronde(8, r * 0.45, creneau);
  const vitrail = (x: number, z: number, a: number): void =>
    void s.bloc(C, [x, 2.6 + h * 0.36, z], [0.16, 0.5, 0.2], 0.08, 'equipe', {
      rot: [0, a, 0],
      matiere: 'lueur',
    });
  ronde(6, r * 0.41, vitrail, PI / 6);
  porte(s, r * 0.72, 0.62, 1.7, 'equipe');
  for (const x of [-1.35, 1.35]) etendard(s, x, r * 0.8, 3.1, 0, 0.38, 1.7);
  if (age === 2) contreforts(s, 4, r * 0.82, 2.6, 0.4, PI / 4);
  // les tours d'angle : quatre à l'âge 3, huit à l'âge 4
  if (age > 2) ronde(4, r * 0.84, (x, z) => tourelle(s, n, x, z, 0.62, 3.2 + age * 0.3), PI / 4);
  if (age > 3) {
    ronde(4, r * 0.62, (x, z) => tourelle(s, n, x, z, 0.44, 6.2), 0);
    const griffe = (x: number, z: number): void =>
      void s.ruban(C, [[x, 5, z], [x * 1.5, 7.4, z * 1.5], [x * 1.15, 9.8, z * 1.15]], 0.3, 0.05, t.bord, metal); // prettier-ignore
    ronde(4, r * 0.5, griffe, PI / 4);
    s.anneau(O.flotte, [0, 6.6, 0], r * 0.86, 0.07, t.bord, metal);
    ronde(8, r * 0.86, (x, z) => void s.cristal(O.flotte, [x, 6.6, z], [0.17, 0.46, 0.17], 'equipe'));
  }
  coeur(s, 3.55 + h, 0.42 + age * 0.13, 0.75 + age * 0.26);
  return s;
}

/** Premier âge : une palissade, un donjon de bois et un feu d'alarme. */
function fort(s: Sculpture): Sculpture {
  const t = STYLES[1];
  assise(s, 1, 2.9);
  const pieu = (x: number, z: number, a: number): void => {
    if (cos(a) > 0.86) return;
    s.membre(C, [x, 0, z], [x, 1.35 + (sin(a * 9) + 1) * 0.1, z], 0.2, 0.17, t.mur, roc);
    s.disque(C, [x, 1.62 + (sin(a * 9) + 1) * 0.1, z], 0.17, 0.02, 0.2, t.clair, roc);
  };
  ronde(26, 2.75, pieu);
  s.bloc(C, [0, 1.5, 0], [1.25, 1.5, 1.25], 0.08, t.mur, roc);
  for (const y of [0.7, 1.7, 2.7]) s.bloc(C, [0, y, 0], [1.32, 0.09, 1.32], 0.04, t.bord, roc);
  s.bloc(C, [0, 3.15, 0], [1.6, 0.13, 1.6], 0.05, t.sombre, roc);
  for (const x of [-1.4, 1.4])
    for (const z of [-1.4, 1.4]) s.membre(C, [x, 3.2, z], [x, 4.5, z], 0.1, 0.09, t.bord, roc);
  fleche(s, 1, [0, 4.4, 0], 2.25, 1.7);
  porte(s, 1.2, 0.5, 1.4, 'equipe');
  for (const x of [-1.7, 1.7]) etendard(s, x, 2.6, 2.9, 0, 0.36, 1.5);
  s.cristal(O.flotte, [0, 7.05, 0], [0.34, 0.62, 0.34], 'equipe');
  return s;
}

function cheminee(s: Sculpture, n: Niveau, x: number, z: number, r: number, h: number): void {
  const t = STYLES[n];
  s.disque(C, [x, h / 2 + 0.4, z], r * 1.35, r, h / 2, t.clair, roc);
  s.anneau(C, [x, h + 0.4, z], r * 1.08, 0.09, t.bord, t.cercle);
  s.boule(C, [x, h + 0.46, z], [r * 0.78, r * 0.5, r * 0.78], BRAISE, { matiere: 'lueur' });
}

/** Forge : foyer, cheminées et marteau géant. */
export function forge(n: Niveau): Sculpture {
  const s = new Sculpture();
  const t = STYLES[n];
  const e = 0.72 + n * 0.085;
  const h = [0, 0.7, 0.85, 1.05, 1.55, 1.8][n] ?? 1;
  assise(s, n, 1.95 + n * 0.14);
  if (n === 1) {
    // un simple auvent au-dessus du foyer
    for (const x of [-1.25, 1.25]) for (const z of [-1, 0.9]) s.membre(C, [x, 0, z], [x, 1.8, z], 0.11, 0.1, t.bord, roc); // prettier-ignore
    s.bloc(C, [-0.35, 0.5, -0.35], [0.62, 0.45, 0.5], 0.12, 0x8d8272, roc);
    s.boule(C, [-0.35, 0.98, -0.35], [0.45, 0.2, 0.34], BRAISE, { matiere: 'lueur' });
    pignon(s, 1, 1.75, 1.6, 1.4, 0.75, -0.05);
  } else {
    s.bloc(C, [0, 0.3 + h, -0.2], [1.55 * e, h, 1.25 * e], 0.14, t.mur, roc);
    porte(s, 1.05 * e, 0.62 * e, 1.1, BRAISE);
    pignon(s, n, 0.25 + h * 2, 1.7 * e, 1.45 * e, 0.62 + n * 0.09, -0.2);
    cheminee(s, n, -1.0 * e, -0.75, 0.32 + n * 0.02, 2.3 + n * 0.42);
  }
  if (n > 2) cheminee(s, n, 0.75, -1.05, 0.3, 2.5 + n * 0.36);
  if (n > 3) cheminee(s, n, -0.1, -1.4, 0.34, 3.3 + n * 0.42);
  // l'enclume, puis le marteau, l'emblème : il grossit et finit en or
  const [x, z] = [1.05 + n * 0.1, 0.95 + n * 0.08];
  s.bloc(C, [x, 0.62, z], [0.24, 0.32, 0.2], 0.06, 0x2a2f3d, metal);
  s.bloc(C, [x, 0.98, z], [0.46, 0.13, 0.26], 0.06, ACIER, metal);
  const g = 0.62 + n * 0.13;
  const y = 0.9 + h * 1.5;
  const bout: V3 = [x + 0.55 * g, y + 1.35 * g, z - 0.5];
  s.membre(C, [x - 0.35 * g, y - 0.2 * g, z - 0.5], bout, 0.09 * g, 0.1 * g, 0x4a3022, roc);
  s.bloc(C, bout, [0.54 * g, 0.34 * g, 0.36 * g], 0.07, n > 4 ? OR : ACIER, { ...metal, rot: [0, 0, 0.87] });
  s.bloc(C, bout, [0.13 * g, 0.37 * g, 0.39 * g], 0.03, n > 4 ? 'equipe' : t.bord, {
    ...metal,
    rot: [0, 0, 0.87],
  });
  prestige(s, n, 2.15 + (n - 4) * 0.15, 0.9 + h * 2);
  return s;
}

/** Tas de pièces au pied du trésor. */
function pieces(s: Sculpture, x: number, z: number, g: number): void {
  s.boule(C, [x, 0.5, z], [0.5 * g, 0.36 * g, 0.44 * g], 0xe3ad45, metal);
  for (let i = 0; i < 5; i++) {
    const c: V3 = [
      x + sin(i * 2.4) * 0.3 * g,
      0.5 + (0.26 + (i % 2) * 0.08) * g,
      z + cos(i * 2.4) * 0.26 * g,
    ];
    s.disque(C, c, 0.15 * g, 0.15 * g, 0.035, 0xffd76a, { ...metal, rot: [0.4 * i, 0, 0.5] });
  }
}

/** Trésor : du coffre sous un abri à la rotonde d'or, sa pièce géante au-dessus. */
export function tresor(n: Niveau): Sculpture {
  const s = new Sculpture();
  const t = STYLES[n];
  const r = 0.95 + n * 0.13;
  const h = [0, 1.3, 1.6, 1.75, 2.2, 2.5][n] ?? 1.7;
  assise(s, n, 1.9 + n * 0.14);
  let sommet: number;
  if (n === 1) {
    for (const x of [-1, 1]) for (const z of [-0.8, 0.8]) s.membre(C, [x, 0, z], [x, 1.6, z], 0.1, 0.09, t.bord, roc); // prettier-ignore
    s.bloc(C, [0, 0.45, 0], [0.7, 0.36, 0.46], 0.08, 0x7a4a26, roc);
    s.bloc(C, [0, 0.62, 0], [0.74, 0.06, 0.5], 0.03, OR, metal);
    fleche(s, 1, [0, 1.55, 0], 1.75, 0.95);
    sommet = 2.6;
  } else {
    s.disque(C, [0, 0.3 + h / 2, 0], r, r * 0.95, h / 2, n > 2 ? t.sombre : t.mur, roc);
    if (n > 2) {
      const colonne = (x: number, z: number): void => {
        s.membre(C, [x, 0.4, z], [x, 0.25 + h, z], 0.17, 0.14, t.clair, roc);
        s.boule(C, [x, 0.25 + h, z], [0.21, 0.1, 0.21], t.bord, t.cercle);
      };
      ronde(8, r * 1.22, colonne, PI / 8);
    }
    s.disque(C, [0, 0.42 + h, 0], r * 1.42, r * 1.38, 0.16, t.mur, roc);
    if (n === 2) fleche(s, 2, [0, 0.5 + h, 0], r * 1.45, 1.25);
    else s.boule(C, [0, 0.5 + h, 0], [r * 1.18, r * (0.72 + n * 0.05), r * 1.18], OR, metal);
    porte(s, r * 0.98, 0.45, 1.0, 0xffd24a);
    sommet = 0.5 + h + (n === 2 ? 1.25 : r * (0.72 + n * 0.05));
    if (n > 3) {
      // lanterneau, et petits dômes tout autour
      s.disque(C, [0, sommet + 0.2, 0], 0.5, 0.42, 0.34, t.clair, roc);
      s.boule(C, [0, sommet + 0.5, 0], [0.5, 0.42, 0.5], OR, metal);
      sommet += 0.9;
    }
    if (n > 4)
      ronde(4, r * 1.32, (x, z) => void s.boule(C, [x, 0.75 + h, z], [0.44, 0.5, 0.44], OR, metal), PI / 4);
  }
  const tas: V3[] = [[1.5, 0, 1.35], [-1.5, 0, 1.35], [1.0, 0, 1.95], [-0.95, 0, 1.95]]; // prettier-ignore
  for (const [x, , z] of tas.slice(0, n - 1)) pieces(s, x, z, 0.7 + n * 0.1);
  const g = 0.34 + n * 0.075;
  s.disque(O.flotte, [0, sommet + 0.3 + g, 0], g, g, 0.09, 0xffd24a, { rot: [PI / 2, 0, 0], ...metal });
  s.cristal(O.flotte, [0, sommet + 0.3 + g, 0], [g * 0.4, g * 0.56, 0.16], 'equipe');
  prestige(s, n, 2.3 + (n - 4) * 0.15, 0.6 + h);
  return s;
}

/** Bouclier d'équipe et lames croisées : l'emblème de la salle d'armes. */
function armes(s: Sculpture, n: Niveau, y: number, z: number, g: number): void {
  const t = STYLES[n];
  s.disque(C, [0, y, z], 0.5 * g, 0.5 * g, 0.1, 'equipe', { rot: [PI / 2, 0, 0], matiere: 'laque', rigide: true }); // prettier-ignore
  s.anneau(C, [0, y, z + 0.05], 0.5 * g, 0.075, t.bord, { ...t.cercle, rot: [PI / 2, 0, 0] });
  s.boule(C, [0, y, z + 0.12], 0.14 * g, t.bord, t.cercle);
  for (const x of [-1, 1]) {
    s.membre(C, [x * 0.75 * g, y - 0.75 * g, z - 0.08], [x * -0.8 * g, y + 1.05 * g, z - 0.08], 0.1 * g, 0.03, 0xd5dce8, metal); // prettier-ignore
    s.membre(C, [x * 0.82 * g, y - 0.36 * g, z - 0.08], [x * 0.36 * g, y - 0.6 * g, z - 0.08], 0.06, 0.06, t.bord, t.cercle); // prettier-ignore
  }
}

/** Salle d'armes : de la tente de campagne au château à quatre tours. */
export function halle(n: Niveau): Sculpture {
  const s = new Sculpture();
  const t = STYLES[n];
  const e = 0.72 + n * 0.085;
  const h = [0, 0.4, 0.8, 1, 1.25, 1.5][n] ?? 1;
  assise(s, n, 1.95 + n * 0.14);
  if (n === 1) {
    for (const c of [-1, 1])
      s.bloc(C, [c * 0.62, 0.95, -0.1], [1.13, 0.06, 1.35], 0.04, 'equipe', { rot: [0, 0, c * -0.98] });
    s.membre(C, [0, 1.92, -1.55], [0, 1.92, 1.35], 0.08, 0.08, t.bord, roc);
    armes(s, 1, 0.85, 1.55, 0.72);
    return s;
  }
  s.bloc(C, [0, 0.3 + h, -0.1], [1.7 * e, h, 1.25 * e], 0.12, t.mur, roc);
  if (n > 2) s.bloc(C, [0, 0.32 + h * 2, -0.1], [1.85 * e, 0.16, 1.4 * e], 0.06, t.sombre, roc);
  pignon(s, n, 0.38 + h * 2, 1.75 * e, 1.5 * e, 0.7 + n * 0.1, -0.1);
  porte(s, 1.15 * e, 0.58, 1.0 + n * 0.06, 'equipe');
  armes(s, n, 1.0 + h * 2, 1.62 * e, 0.62 + n * 0.09);
  if (n === 3) for (const x of [-1.85, 1.85]) etendard(s, x, 1.4, 2.8, 0, 0.3, 1.3);
  if (n > 3) for (const x of [-1, 1]) tourelle(s, n, x * 1.85, 0.95, 0.46, 2.6 + n * 0.2);
  if (n > 4) for (const x of [-1, 1]) tourelle(s, n, x * 1.85, -1.25, 0.46, 4.4);
  if (n > 4) prestige(s, n, 2.45, 0.8 + h * 2 + 1);
  return s;
}
