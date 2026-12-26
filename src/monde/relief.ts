/* Le relief de la carte, tiré du terrain de la simulation : hauteur du sol (falaises, lit de la rivière,
   montagnes tout autour) et part de chaque matière (sentier, dalles, roche, sous-bois). Purement visuel. */
import { CASE, TAILLE_CARTE } from '../donnees/reglages';
import { bruit } from '../simulation/alea';
import { CENTRE, distance, distanceSegment, positionQg, SIEGES, troncons } from '../simulation/carte';
import { SCENES_MASCOTTE } from '../simulation/lieux';
import { CASES, DEMI_ROUTE, RAYON_PLACE_CENTRE, SOL, TERRAIN } from '../simulation/terrain';
import type { Vec } from '../simulation/types';

/** Marge de décor autour de la carte, et mètres entre deux points de la grille. */
export const MARGE = 26;
export const MAILLE = 0.75;
/** Hauteur de la surface de l'eau. */
export const NIVEAU_EAU = -0.42;
export const COTE = TAILLE_CARTE + 2 * MARGE;
/** Points sur un côté de la grille. */
export const POINTS = Math.round(COTE / MAILLE) + 1;

const lisse = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Bruit continu entre 0 et 1, de maille `m` mètres. */
export function onde(x: number, y: number, m: number, sel: number): number {
  const gx = x / m;
  const gy = y / m;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = lisse(0, 1, gx - x0);
  const fy = lisse(0, 1, gy - y0);
  const haut = bruit(x0, y0, sel) * (1 - fx) + bruit(x0 + 1, y0, sel) * fx;
  const bas = bruit(x0, y0 + 1, sel) * (1 - fx) + bruit(x0 + 1, y0 + 1, sel) * fx;
  return haut * (1 - fy) + bas * fy;
}

/** Moyenne glissante sur la grille (deux passes, rayon en points). */
function floute(g: Float32Array, r: number): Float32Array {
  let a = g;
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
  ] as const) {
    const b = new Float32Array(a.length);
    for (let y = 0; y < POINTS; y++)
      for (let x = 0; x < POINTS; x++) {
        let s = 0;
        for (let k = -r; k <= r; k++) {
          const xx = Math.min(POINTS - 1, Math.max(0, x + dx * k));
          const yy = Math.min(POINTS - 1, Math.max(0, y + dy * k));
          s += a[yy * POINTS + xx] ?? 0;
        }
        b[y * POINTS + x] = s / (2 * r + 1);
      }
    a = b;
  }
  return a;
}

/** Abscisse (ou ordonnée) sur la carte d'un point de la grille. */
export const coord = (i: number): number => i * MAILLE - MARGE;

function masque(test: (sol: number, p: Vec) => boolean, dehors: number): Float32Array {
  const g = new Float32Array(POINTS * POINTS);
  for (let j = 0; j < POINTS; j++)
    for (let i = 0; i < POINTS; i++) {
      const cx = Math.floor(coord(i) / CASE);
      const cy = Math.floor(coord(j) / CASE);
      const dans = cx >= 0 && cy >= 0 && cx < CASES && cy < CASES;
      g[j * POINTS + i] = dans
        ? Number(test(TERRAIN[cy * CASES + cx] ?? 0, { x: coord(i), y: coord(j) }))
        : dehors;
    }
  return g;
}

export interface Relief {
  hauteur: Float32Array;
  /** Quatre parts par point : sentier, dalles, roche, sous-bois. */
  matieres: Uint8Array;
}

const TRONCONS = troncons();
const PLACES: { pos: Vec; rayon: number }[] = [
  { pos: CENTRE, rayon: RAYON_PLACE_CENTRE + 1 },
  ...SIEGES.map((s) => ({ pos: positionQg(s), rayon: 9 })),
  ...SCENES_MASCOTTE.map((pos) => ({ pos, rayon: 5 })),
];

/** Part de dalles : les places, et des plaques de l'ancienne chaussée au milieu des avenues. */
function partDalles(p: Vec, versRoute: number): number {
  let part = 0;
  for (const l of PLACES) {
    const d = distance(p, l.pos) + (onde(p.x, p.y, 2.2, 31) - 0.5) * 2.4;
    part = Math.max(part, 1 - lisse(l.rayon - 1, l.rayon + 0.6, d));
  }
  const chaussee = lisse(0.42, 0.6, onde(p.x, p.y, 7, 33)) * (1 - lisse(1, DEMI_ROUTE, versRoute));
  return Math.max(part, chaussee * 0.95);
}

function hauteurEn(p: Vec, roche: number, eau: number): number {
  const bosse = (onde(p.x, p.y, 9, 11) - 0.5) * 0.35;
  const aretes = Math.abs(onde(p.x, p.y, 5, 12) - 0.5) * 2;
  const falaise = lisse(0.18, 0.62, roche) * (2 + onde(p.x, p.y, 13, 13) * 2.6 + aretes * 1.1);
  const bord = Math.max(-p.x, p.x - TAILLE_CARTE, -p.y, p.y - TAILLE_CARTE, 0);
  const montagne = lisse(0, MARGE, bord) * (7 + onde(p.x, p.y, 11, 14) * 9);
  return bosse * (1 - eau) + falaise + montagne - lisse(0.25, 0.85, eau) * 1.7;
}

export function calculeRelief(): Relief {
  const roche = floute(
    masque((s) => s === SOL.roche, 1),
    2,
  );
  const eau = floute(
    masque((s, p) => s === SOL.eau || s === SOL.mare || (s === SOL.pont && distance(p, CENTRE) > 16), 0),
    2,
  );
  const bois = floute(
    masque((s) => s === SOL.arbre || s === SOL.roche || s === SOL.marais, 1),
    4,
  );
  const hauteur = new Float32Array(POINTS * POINTS);
  const matieres = new Uint8Array(POINTS * POINTS * 4);
  for (let j = 0; j < POINTS; j++)
    for (let i = 0; i < POINTS; i++) {
      const k = j * POINTS + i;
      const p = { x: coord(i), y: coord(j) };
      hauteur[k] = hauteurEn(p, roche[k] ?? 0, eau[k] ?? 0);
      const route = Math.min(...TRONCONS.map(([a, b]) => distanceSegment(p, a, b)));
      const bordRoute = route + (onde(p.x, p.y, 2.6, 21) - 0.5) * 2.4;
      const parts = [
        1 - lisse(DEMI_ROUTE - 0.7, DEMI_ROUTE + 1, bordRoute),
        partDalles(p, route) * (1 - (eau[k] ?? 0)),
        lisse(0.22, 0.55, roche[k] ?? 0),
        lisse(0.1, 0.55, (bois[k] ?? 0) + (onde(p.x, p.y, 6, 22) - 0.55) * 0.8),
      ];
      parts.forEach((v, c) => (matieres[k * 4 + c] = Math.round(Math.max(0, Math.min(1, v)) * 255)));
    }
  return { hauteur, matieres };
}

let commun: Relief | null = null;
export const relief = (): Relief => (commun ??= calculeRelief());

/** Hauteur du sol sous un point de la carte (interpolée). */
export function hauteurSol(x: number, y: number): number {
  const { hauteur } = relief();
  const gx = Math.max(0, Math.min(POINTS - 1.001, (x + MARGE) / MAILLE));
  const gy = Math.max(0, Math.min(POINTS - 1.001, (y + MARGE) / MAILLE));
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const v = (i: number, j: number): number => hauteur[(y0 + j) * POINTS + x0 + i] ?? 0;
  const fx = gx - x0;
  const fy = gy - y0;
  return (v(0, 0) * (1 - fx) + v(1, 0) * fx) * (1 - fy) + (v(0, 1) * (1 - fx) + v(1, 1) * fx) * fy;
}

/** Hauteur où marchent les personnages : le tablier des ponts passe au-dessus de l'eau. */
export const hauteurMarche = (x: number, y: number): number => Math.max(hauteurSol(x, y), PONT_BAS);
/** Hauteur minimale d'un passage : les ponts et les gués affleurent. */
const PONT_BAS = -0.12;
