/* Le terrain de la carte, case par case : herbe, avenues, rivière et ponts, places, rochers, arbres, mares
   et marécages.
   Il est fixe (le même à chaque partie, calculé une fois) : rien à transmettre sur le réseau. */
import { CASE, TAILLE_CARTE } from '../donnees/reglages';
import { bruit } from './alea';
import {
  ANTENNES,
  CAMPS,
  CENTRE,
  LIEUX_BOSS,
  POINTS_COLIS,
  SIEGES,
  distance,
  distanceSegment,
  positionQg,
  positionsEmplacements,
  troncons,
} from './carte';
import { HERBES, LIEUX_FONTAINES, LIEUX_PLANTES, MARES, SCENES_MASCOTTE } from './lieux';
import type { Vec } from './types';

export const SOL = {
  herbe: 0,
  route: 1,
  eau: 2,
  pont: 3,
  roche: 4,
  arbre: 5,
  place: 6,
  fleurs: 7,
  mare: 8,
  marais: 9,
} as const;
export type Sol = (typeof SOL)[keyof typeof SOL];

/** Nombre de cases sur un côté. */
export const CASES = TAILLE_CARTE / CASE;

export const DEMI_ROUTE = 2.6;
export const DEMI_RIVIERE = 3.2;
export const RAYON_PLACE_CENTRE = 8;
export const RAYON_PLACE_QG = 6;
const SEUIL_ROCHE = 0.64;
const MAILLE_RELIEF = 5;

/** Ligne médiane de la rivière (elle serpente d'ouest en est au milieu de la carte). */
export const milieuRiviere = (x: number): number => TAILLE_CARTE / 2 + 3 * Math.sin(x / 9);

/** Bruit lissé (relief) : interpolation du bruit d'une grille grossière. */
function relief(cx: number, cy: number): number {
  const gx = cx / MAILLE_RELIEF;
  const gy = cy / MAILLE_RELIEF;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = gx - x0;
  const fy = gy - y0;
  const haut = bruit(x0, y0, 7) * (1 - fx) + bruit(x0 + 1, y0, 7) * fx;
  const bas = bruit(x0, y0 + 1, 7) * (1 - fx) + bruit(x0 + 1, y0 + 1, 7) * fx;
  return haut * (1 - fy) + bas * fy;
}

const TRONCONS = troncons();
const QGS = SIEGES.map(positionQg);
const EMPLACEMENTS = SIEGES.flatMap(positionsEmplacements);
const LIBRES: readonly { pos: Vec; rayon: number }[] = [
  ...QGS.map((pos) => ({ pos, rayon: 24 })),
  ...CAMPS.map((c) => ({ pos: c.pos, rayon: 7 })),
  ...ANTENNES.map((pos) => ({ pos, rayon: 6 })),
  ...POINTS_COLIS.map((pos) => ({ pos, rayon: 3.5 })),
  { pos: CENTRE, rayon: 13 },
  ...SCENES_MASCOTTE.map((pos) => ({ pos, rayon: 7 })),
  ...LIEUX_BOSS.map((pos) => ({ pos, rayon: 7 })),
  ...LIEUX_FONTAINES.map((pos) => ({ pos, rayon: 6 })),
  ...LIEUX_PLANTES.map((p) => ({ pos: p.pos, rayon: 5 })),
  ...HERBES.map((h) => ({ pos: h.pos, rayon: h.rayon + 2 })),
  ...MARES.map((m) => ({ pos: m.pos, rayon: m.marais + 2 })),
];

/** Bord de rivière marécageux, loin du centre et par endroits seulement. */
const RIVE_MARAIS = 2.6;
function marecage(p: Vec, cx: number, cy: number): boolean {
  const mare = MARES.find((m) => distance(p, m.pos) < m.marais);
  if (mare) return true;
  const rive = Math.abs(p.y - milieuRiviere(p.x)) < DEMI_RIVIERE + RIVE_MARAIS;
  return rive && Math.abs(p.x - CENTRE.x) > 18 && relief(cx + 40, cy) > 0.5;
}

const procheRoute = (p: Vec, marge: number): boolean =>
  TRONCONS.some(([a, b]) => distanceSegment(p, a, b) < marge);

function solDe(cx: number, cy: number): Sol {
  const p = { x: (cx + 0.5) * CASE, y: (cy + 0.5) * CASE };
  const bord = cx === 0 || cy === 0 || cx === CASES - 1 || cy === CASES - 1;
  if (bord) return SOL.roche;
  if (distance(p, CENTRE) < RAYON_PLACE_CENTRE) return SOL.place;
  if (QGS.some((q) => distance(p, q) < RAYON_PLACE_QG)) return SOL.place;
  const route = procheRoute(p, DEMI_ROUTE);
  const eau = Math.abs(p.y - milieuRiviere(p.x)) < DEMI_RIVIERE;
  if (route) return eau ? SOL.pont : SOL.route;
  if (eau) return SOL.eau;
  if (MARES.some((m) => distance(p, m.pos) < m.eau)) return SOL.mare;
  if (EMPLACEMENTS.some((e) => distance(p, e) < 3)) return SOL.herbe;
  if (marecage(p, cx, cy) && !procheRoute(p, 4)) return SOL.marais;
  const libre = LIBRES.some((l) => distance(p, l.pos) < l.rayon) || procheRoute(p, 5.5);
  if (!libre && relief(cx, cy) > SEUIL_ROCHE) return SOL.roche;
  const h = bruit(cx, cy, 3);
  if (!libre && h > 0.84) return SOL.arbre;
  return h > 0.72 ? SOL.fleurs : SOL.herbe;
}

export const TERRAIN: Uint8Array = (() => {
  const t = new Uint8Array(CASES * CASES);
  for (let cy = 0; cy < CASES; cy++) for (let cx = 0; cx < CASES; cx++) t[cy * CASES + cx] = solDe(cx, cy);
  return t;
})();

export function solEn(x: number, y: number): Sol {
  const cx = Math.floor(x / CASE);
  const cy = Math.floor(y / CASE);
  if (cx < 0 || cy < 0 || cx >= CASES || cy >= CASES) return SOL.roche;
  return (TERRAIN[cy * CASES + cx] ?? SOL.roche) as Sol;
}

/** Les héros ne traversent ni l'eau (rivière, mares), ni les rochers, ni les arbres. */
export function bloque(x: number, y: number): boolean {
  const s = solEn(x, y);
  return s === SOL.eau || s === SOL.mare || s === SOL.roche || s === SOL.arbre;
}
