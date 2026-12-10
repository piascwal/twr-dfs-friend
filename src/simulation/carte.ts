/* Géographie de la carte : un village par coin, trois routes qui partent de chaque village
   (le bord dans le sens horaire, la diagonale par le centre, le bord dans l'autre sens). */
import {
  DISTANCE_GARDE,
  NB_EMPLACEMENTS,
  RAYON_EMPLACEMENTS,
  RECUL_QG,
  TAILLE_CARTE,
} from '../donnees/reglages';
import type { Siege, Vec } from './types';

export const SIEGES: readonly Siege[] = [0, 1, 2, 3];
export const NB_ROUTES = 3;

const loin = TAILLE_CARTE - RECUL_QG;
const POSITIONS_QG: Record<Siege, Vec> = {
  0: { x: RECUL_QG, y: RECUL_QG },
  1: { x: loin, y: RECUL_QG },
  2: { x: loin, y: loin },
  3: { x: RECUL_QG, y: loin },
};

export const CENTRE: Vec = { x: TAILLE_CARTE / 2, y: TAILLE_CARTE / 2 };

export const positionQg = (siege: Siege): Vec => ({ ...POSITIONS_QG[siege] });

export const siegeSuivant = (siege: Siege, pas: number): Siege => ((((siege + pas) % 4) + 4) % 4) as Siege;

/** Emplacements à bâtir, en anneau autour du QG. */
export function positionsEmplacements(siege: Siege): Vec[] {
  const c = POSITIONS_QG[siege];
  return Array.from({ length: NB_EMPLACEMENTS }, (_, i) => {
    const angle = ((i + 0.5) / NB_EMPLACEMENTS) * Math.PI * 2;
    return { x: c.x + Math.cos(angle) * RAYON_EMPLACEMENTS, y: c.y + Math.sin(angle) * RAYON_EMPLACEMENTS };
  });
}

const normalise = (v: Vec): Vec => {
  const l = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / l, y: v.y / l };
};

/** Direction de départ d'une route : 0 bord horaire, 1 centre, 2 bord antihoraire. */
function directionRoute(siege: Siege, route: number): Vec {
  const depart = POSITIONS_QG[siege];
  const vers = route === 1 ? CENTRE : POSITIONS_QG[siegeSuivant(siege, route === 0 ? 1 : -1)];
  return normalise({ x: vers.x - depart.x, y: vers.y - depart.y });
}

/** Où attendent les fêtards en défense, sur leur route, devant le QG. */
export function pointDeGarde(siege: Siege, route: number): Vec {
  const c = POSITIONS_QG[siege];
  const d = directionRoute(siege, route);
  return { x: c.x + d.x * DISTANCE_GARDE, y: c.y + d.y * DISTANCE_GARDE };
}

/** Cible d'une route : le premier ennemi vivant dans son sens (ou le plus proche par le centre). */
export function cibleDeRoute(siege: Siege, route: number, vivants: readonly Siege[]): Siege | null {
  const ennemis = vivants.filter((s) => s !== siege);
  if (ennemis.length === 0) return null;
  const ordre = route === 0 ? [1, 2, 3] : route === 2 ? [-1, -2, -3] : [2, 1, -1];
  for (const pas of ordre) {
    const s = siegeSuivant(siege, pas);
    if (ennemis.includes(s)) return s;
  }
  return null;
}

/** Points de passage d'une route, du QG de `siege` jusqu'à celui de `cible`. */
export function cheminRoute(siege: Siege, route: number, cible: Siege): Vec[] {
  if (route === 1) {
    const points = [{ ...CENTRE }];
    return [...points, positionQg(cible)];
  }
  const sens = route === 0 ? 1 : -1;
  const points: Vec[] = [];
  let courant = siege;
  do {
    courant = siegeSuivant(courant, sens);
    points.push(positionQg(courant));
  } while (courant !== cible && points.length < 4);
  return points;
}

export const distance = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);

export const borneCarte = (v: number): number => Math.min(TAILLE_CARTE - 1, Math.max(1, v));
