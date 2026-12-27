/* Les cinq niveaux d'un bâtiment, reconnaissables d'un coup d'œil à leur matière : bois et paille, pierre des
   champs et tuiles, pierre taillée et bronze, forteresse claire et or, puis marbre, or et cristaux. Il grandit à
   chaque fois. */
import { contreforts, etendard, ronde, C, metal, roc } from './maconnerie';
import { O } from './os';
import type { Options, Sculpture, Teinte } from './sculpture';

export type Niveau = 1 | 2 | 3 | 4 | 5;

export interface Style {
  mur: number;
  /** Pierre d'angle, colonnes, encadrements. */
  clair: number;
  sombre: number;
  toit: Teinte;
  /** Matière du toit. */
  peau: Options;
  bord: number;
  /** Matière des cerclages : du bois au niveau 1, du métal ensuite. */
  cercle: Options;
}

const bois: Options = { matiere: 'cuir', rigide: true };
const laque: Options = { matiere: 'laque', rigide: true };

export const STYLES: Record<Niveau, Style> = {
  1: { mur: 0x9c6a3c, clair: 0xb98a55, sombre: 0x6a4526, toit: 0xe0b552, peau: roc, bord: 0x5a3a20, cercle: bois },
  2: { mur: 0xb09a7c, clair: 0xc9b799, sombre: 0x7c6a54, toit: 0xb4472c, peau: roc, bord: 0x66707f, cercle: metal },
  3: { mur: 0x747d90, clair: 0x9aa3b4, sombre: 0x434b5e, toit: 'equipe', peau: laque, bord: 0xc99a4b, cercle: metal },
  4: { mur: 0xa9b4c8, clair: 0xd3dae6, sombre: 0x4d5a78, toit: 'equipe', peau: laque, bord: 0xffbe3d, cercle: metal },
  5: { mur: 0xf1e9d8, clair: 0xffffff, sombre: 0xb99a5e, toit: 0xffbf3a, peau: metal, bord: 0xffc94a, cercle: metal },
}; // prettier-ignore

/** Soubassement : terre battue et rondins, dallage, puis marches de pierre de plus en plus hautes. */
export function assise(s: Sculpture, n: Niveau, r: number): void {
  const t = STYLES[n];
  if (n === 1) {
    s.disque(C, [0, 0.06, 0], r * 1.12, r, 0.1, 0x8a6a45, roc);
    ronde(9, r * 1.02, (x, z) => void s.boule(C, [x, 0.1, z], [0.24, 0.17, 0.2], 0x9d9484, roc), 0.3);
    return;
  }
  const h = 0.24 + n * 0.08;
  s.disque(C, [0, h * 0.3, 0], r * 1.12, r * 1.06, h * 0.32, t.sombre, roc);
  s.disque(C, [0, h * 0.8, 0], r, r * 0.96, h * 0.35, t.mur, roc);
  if (n > 2) s.anneau(C, [0, h * 1.12, 0], r * 0.93, 0.05 + n * 0.012, t.bord, t.cercle);
}

/** Toit pointu, à quatre ou plusieurs pans arrondis, et son épi. */
export function fleche(
  s: Sculpture,
  n: Niveau,
  [x, y, z]: readonly [number, number, number],
  r: number,
  h: number,
): void {
  // prettier-ignore
  const t = STYLES[n];
  s.disque(C, [x, y + h / 2, z], r, 0.04, h / 2, t.toit, t.peau);
  s.anneau(C, [x, y + 0.05, z], r * 0.96, 0.06, t.bord, t.cercle);
  if (n > 1) s.boule(C, [x, y + h + 0.04, z], 0.09 + n * 0.014, t.bord, t.cercle);
}

/** Toit à deux pentes, faîte le long de x. */
export function pignon(s: Sculpture, n: Niveau, y: number, l: number, p: number, h: number, z = 0): void {
  const t = STYLES[n];
  const pente = Math.atan2(h, p);
  const demi = Math.hypot(p, h) / 2;
  for (const c of [-1, 1])
    s.bloc(C, [0, y + h / 2, z + (c * p) / 2], [l, 0.11, demi + 0.1], 0.05, t.toit, { ...t.peau, rot: [c * pente, 0, 0] }); // prettier-ignore
  s.membre(C, [-l - 0.06, y + h + 0.06, z], [l + 0.06, y + h + 0.06, z], 0.11, 0.11, t.bord, t.cercle);
}

/** Tourelle d'angle coiffée d'une flèche. */
export function tourelle(s: Sculpture, n: Niveau, x: number, z: number, r: number, h: number): void {
  const t = STYLES[n];
  s.disque(C, [x, h / 2 + 0.2, z], r * 1.1, r * 0.92, h / 2, t.clair, roc);
  s.anneau(C, [x, h * 0.62, z], r * 1.02, 0.05, t.bord, t.cercle);
  s.disque(C, [x, h + 0.24, z], r * 0.95, r * 1.22, 0.14, t.sombre, roc);
  fleche(s, n, [x, h + 0.36, z], r * 1.3, r * 2.5);
}

/** Ce que gagne tout bâtiment aux derniers niveaux : piliers et étendards, puis une ronde de cristaux. */
export function prestige(s: Sculpture, n: Niveau, r: number, h: number): void {
  if (n < 4) return;
  contreforts(s, 4, r, h * 0.62, 0.22 + n * 0.012, Math.PI / 4);
  for (const x of [-1, 1]) etendard(s, x * r * 0.98, r * 0.42, h * 0.8 + 0.5, 0.25 * x, 0.32, h * 0.42);
  if (n < 5) return;
  ronde(6, r * 0.8, (x, z, a) => {
    s.cristal(O.flotte, [x, h + 1.15 + (a % 2) * 0.12, z], [0.15, 0.42, 0.15], 'equipe', { rot: [0, a, 0.25] });
  }); // prettier-ignore
  s.anneau(O.flotte, [0, h + 1.1, 0], r * 0.8, 0.05, STYLES[5].bord, metal);
}
