/* Géographie de la carte : un quartier par coin, trois avenues qui partent de chaque QG (le bord dans le
   sens horaire, la diagonale par le centre, le bord dans l'autre sens), deux tours par avenue et par
   joueur, les emplacements à bâtir, les camps neutres, les antennes et les endroits où tombent les colis. */
import { RECUL_QG, TAILLE_CARTE, TOURS } from '../donnees/reglages';
import type { Siege, SorteCamp, Vec } from './types';

export const SIEGES: readonly Siege[] = [0, 1, 2, 3];
export const NB_ROUTES = 3;

/** Les lieux sont notés sur un plan de 120 m de côté, puis mis à l'échelle de la carte. */
const PLAN = 120;
export const surPlan = (x: number, y: number): Vec => ({
  x: (x * TAILLE_CARTE) / PLAN,
  y: (y * TAILLE_CARTE) / PLAN,
});

const loin = TAILLE_CARTE - RECUL_QG;
const POSITIONS_QG: Record<Siege, Vec> = {
  0: { x: RECUL_QG, y: RECUL_QG },
  1: { x: loin, y: RECUL_QG },
  2: { x: loin, y: loin },
  3: { x: RECUL_QG, y: loin },
};
/** Sens vers l'intérieur de la carte pour chaque coin. */
const VERS_INTERIEUR: Record<Siege, Vec> = {
  0: { x: 1, y: 1 },
  1: { x: -1, y: 1 },
  2: { x: -1, y: -1 },
  3: { x: 1, y: -1 },
};

export const CENTRE: Vec = { x: TAILLE_CARTE / 2, y: TAILLE_CARTE / 2 };

export const positionQg = (siege: Siege): Vec => ({ ...POSITIONS_QG[siege] });

export const siegeSuivant = (siege: Siege, pas: number): Siege => ((((siege + pas) % 4) + 4) % 4) as Siege;

export const distance = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);

export const borneCarte = (v: number): number => Math.min(TAILLE_CARTE - 1, Math.max(1, v));

/** Emplacements à bâtir autour du QG, vers l'intérieur, entre les avenues (repère du coin). */
const EMPLACEMENTS_LOCAUX: readonly Vec[] = [
  { x: -8, y: -8 },
  { x: -9, y: 1 },
  { x: 1, y: -9 },
  { x: -9, y: 10 },
  { x: 10, y: -9 },
  { x: 10, y: 5 },
  { x: 5, y: 10 },
  { x: 16, y: 9 },
  { x: 9, y: 16 },
];
export const NB_EMPLACEMENTS = EMPLACEMENTS_LOCAUX.length;

/** Des points du repère d'un coin, posés sur la carte autour du QG de ce siège. */
export function autourDuQg(siege: Siege, locaux: readonly Vec[]): Vec[] {
  const c = POSITIONS_QG[siege];
  const s = VERS_INTERIEUR[siege];
  return locaux.map((l) => ({ x: c.x + l.x * s.x, y: c.y + l.y * s.y }));
}

export const positionsEmplacements = (siege: Siege): Vec[] => autourDuQg(siege, EMPLACEMENTS_LOCAUX);

/** Premier point visé par une avenue : le QG voisin (bords) ou le centre. */
function premierBut(siege: Siege, route: number): Vec {
  if (route === 1) return CENTRE;
  return POSITIONS_QG[siegeSuivant(siege, route === 0 ? 1 : -1)];
}

/** Point de l'avenue à `d` mètres du QG. */
export function pointSurRoute(siege: Siege, route: number, d: number): Vec {
  const a = POSITIONS_QG[siege];
  const b = premierBut(siege, route);
  const l = distance(a, b) || 1;
  return { x: a.x + ((b.x - a.x) * d) / l, y: a.y + ((b.y - a.y) * d) / l };
}

/** Position d'une tour d'avenue (rang 0 extérieure, 1 intérieure). */
export const positionTour = (siege: Siege, route: number, rang: number): Vec =>
  pointSurRoute(siege, route, TOURS.distances[rang] ?? 20);

/** Cible d'une avenue : le premier ennemi vivant dans son sens (ou en face par le centre). */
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

/** Points de passage d'une avenue, du QG de `siege` jusqu'à celui de `cible`. */
export function cheminRoute(siege: Siege, route: number, cible: Siege): Vec[] {
  if (route === 1) return [{ ...CENTRE }, positionQg(cible)];
  const sens = route === 0 ? 1 : -1;
  const points: Vec[] = [];
  let courant = siege;
  do {
    courant = siegeSuivant(courant, sens);
    points.push(positionQg(courant));
  } while (courant !== cible && points.length < 4);
  return points;
}

/** Tronçons des avenues (pour tracer les routes du terrain). */
export function troncons(): [Vec, Vec][] {
  const liste: [Vec, Vec][] = [];
  for (const s of SIEGES) {
    liste.push([POSITIONS_QG[s], POSITIONS_QG[siegeSuivant(s, 1)]]);
    liste.push([POSITIONS_QG[s], CENTRE]);
  }
  return liste;
}

/** Distance d'un point à un segment. */
export function distanceSegment(p: Vec, a: Vec, b: Vec): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/** Deux meutes par coin, entre les avenues, à deux pas de la base (repère du coin). */
const MEUTES_LOCALES: readonly Vec[] = [
  { x: 30, y: 13 },
  { x: 13, y: 30 },
];

/** Camps neutres : les meutes près des bases, les nids au bord de la carte et entre les avenues, les
    dragonnets et les repaires plus au centre. Chaque camp a son symétrique. */
export const CAMPS: readonly { pos: Vec; bonus: 'aucun' | 'force' | 'vitesse'; sorte: SorteCamp }[] = [
  ...SIEGES.flatMap((s) => autourDuQg(s, MEUTES_LOCALES)).map(
    (pos) => ({ pos, bonus: 'aucun', sorte: 'meute' }) as const,
  ),
  { pos: surPlan(60, 34), bonus: 'force', sorte: 'toile' },
  { pos: surPlan(60, 86), bonus: 'force', sorte: 'toile' },
  { pos: surPlan(28, 46), bonus: 'vitesse', sorte: 'toile' },
  { pos: surPlan(92, 74), bonus: 'vitesse', sorte: 'toile' },
  { pos: { x: 84, y: 12 }, bonus: 'vitesse', sorte: 'toile' },
  { pos: { x: 84, y: 156 }, bonus: 'vitesse', sorte: 'toile' },
  { pos: { x: 48, y: 90 }, bonus: 'force', sorte: 'givre' },
  { pos: { x: 120, y: 78 }, bonus: 'force', sorte: 'givre' },
  // un chef et sa bande, entre le centre et les bords
  { pos: surPlan(36, 72), bonus: 'force', sorte: 'repaire' },
  { pos: surPlan(84, 48), bonus: 'vitesse', sorte: 'repaire' },
];

/** Où le boss peut apparaître : au centre, ou dans une des deux clairières symétriques ; tiré au sort
    à chaque fois (et annoncé une minute avant sur la carte) pour ne pas favoriser le plus proche. */
export const LIEUX_BOSS: readonly Vec[] = [{ ...CENTRE }, surPlan(44, 30), surPlan(76, 90)];

/** Recul de la cabane d'un camp derrière ses bestioles (vers l'extérieur de la carte) et son rayon plein. */
const RECUL_CABANE = 4;
export const RAYON_CABANE = 2.2;

/** La cabane d'un camp : fixe sur la carte, elle bloque le passage comme un bâtiment. */
export function cabaneCamp(pos: Vec): Vec {
  const d = distance(pos, CENTRE) || 1;
  return {
    x: pos.x + ((pos.x - CENTRE.x) / d) * RECUL_CABANE,
    y: pos.y + ((pos.y - CENTRE.y) / d) * RECUL_CABANE,
  };
}

/** Obélisques à capturer. */
export const ANTENNES: readonly Vec[] = [surPlan(28, 76), surPlan(92, 44)];

/** Endroits où un colis peut tomber (dans les zones entre les avenues). */
export const POINTS_COLIS: readonly Vec[] = [
  surPlan(46, 26),
  surPlan(76, 26),
  surPlan(26, 70),
  surPlan(94, 50),
  surPlan(46, 96),
  surPlan(76, 96),
  surPlan(26, 34),
  surPlan(94, 86),
];
