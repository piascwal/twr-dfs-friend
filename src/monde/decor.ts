/* Où se pose le petit patrimoine de la carte. Tout est tiré du terrain, une fois : lanternes et clôtures au
   bord des avenues, ruines à la place de quelques arbres (déjà infranchissables), campements près des
   tanières, fanions aux portes des bases. Purement visuel. */
import { CASE, TAILLE_CARTE } from '../donnees/reglages';
import { bruit } from '../simulation/alea';
import { cabaneCamp, CAMPS, CENTRE, distance, positionQg, positionsEmplacements, SIEGES, troncons } from '../simulation/carte'; // prettier-ignore
import { HERBES, LIEUX_FONTAINES, LIEUX_PLANTES, SCENES_MASCOTTE } from '../simulation/lieux';
import { CASES, DEMI_ROUTE, milieuRiviere, SOL, solEn, TERRAIN } from '../simulation/terrain';
import type { Siege, Vec } from '../simulation/types';

import { hauteurSol, NIVEAU_EAU, onde } from './relief';

export interface Ornement {
  id: string;
  pos: Vec;
  hauteur: number;
  cap: number;
  taille: number;
  camp: Siege | null;
}

/** Espace entre deux lanternes, et distance des QG où commencent les abords des avenues. */
const PAS_LANTERNE = 13;
const ABORDS = 15;

const pose = (id: string, pos: Vec, cap = 0, taille = 1, camp: Siege | null = null): Ornement => ({
  id,
  pos,
  cap,
  taille,
  camp,
  hauteur: hauteurSol(pos.x, pos.y),
});

const PRIS: readonly { pos: Vec; rayon: number }[] = [
  ...SIEGES.flatMap(positionsEmplacements).map((pos) => ({ pos, rayon: 3 })),
  ...CAMPS.map((c) => ({ pos: cabaneCamp(c.pos), rayon: 3 })),
  ...SCENES_MASCOTTE.map((pos) => ({ pos, rayon: 5.2 })),
  ...LIEUX_FONTAINES.map((pos) => ({ pos, rayon: 3 })),
  ...LIEUX_PLANTES.map((p) => ({ pos: p.pos, rayon: 2 })),
  ...HERBES.map((h) => ({ pos: h.pos, rayon: h.rayon })),
];
const pre = (p: Vec): boolean => {
  const s = solEn(p.x, p.y);
  return (s === SOL.herbe || s === SOL.fleurs) && !PRIS.some((l) => distance(l.pos, p) < l.rayon);
};

/** Le bord des avenues : fanions aux portes des bases, lanternes, clôtures, chargements et vestiges. */
function avenue(a: Vec, b: Vec, n: number, sortie: Ornement[]): void {
  const long = distance(a, b);
  const [ux, uy] = [(b.x - a.x) / long, (b.y - a.y) / long];
  const bord = (d: number, cote: number, ecart: number): Vec => ({
    x: a.x + ux * d - uy * cote * (DEMI_ROUTE + ecart),
    y: a.y + uy * d + ux * cote * (DEMI_ROUTE + ecart),
  });
  const cap = Math.atan2(ux, uy);
  const ajoute = (o: Ornement): void => {
    if (pre(o.pos)) sortie.push(o);
  };
  let cote = 1;
  for (let d = ABORDS + 6; d < long - 9; d += PAS_LANTERNE) {
    cote = -cote;
    ajoute(pose('lanterne', bord(d, cote, 0.9), cap + (cote > 0 ? 0 : Math.PI), 1));
  }
  for (let d = ABORDS + 2; d < long - 12; d += 2.1) {
    const c = onde(d, n * 40, 9, 71) > 0.6 ? 1 : onde(d, n * 40, 9, 72) > 0.62 ? -1 : 0;
    if (c && bruit(Math.round(d), n, 73) > 0.12) ajoute(pose('cloture', bord(d, c, 1.9), cap + Math.PI / 2));
  }
  for (let d = ABORDS + 8; d < long - 12; d += 9) {
    const v = bruit(Math.round(d), n, 74);
    const c = v * 10 - Math.floor(v * 10) > 0.5 ? 1 : -1;
    if (v < 0.34) ajoute(pose('vestige', bord(d, c, 1.3 + v), v * 40, 1));
    else if (v > 0.74) ajoute(pose('chargement', bord(d, c, 2.6), v * 30, 1.05));
  }
}

/** Fanions de part et d'autre de chaque avenue, à la sortie des bases. */
function portes(siege: Siege, sortie: Ornement[]): void {
  const q = positionQg(siege);
  for (const [a, b] of troncons()) {
    const but = distance(a, q) < 1 ? b : distance(b, q) < 1 ? a : null;
    if (!but) continue;
    const l = distance(q, but);
    const [ux, uy] = [(but.x - q.x) / l, (but.y - q.y) / l];
    for (const c of [-1, 1]) {
      const e = DEMI_ROUTE + 0.7;
      const p = { x: q.x + ux * ABORDS - uy * c * e, y: q.y + uy * ABORDS + ux * c * e };
      if (pre(p)) sortie.push(pose('fanion', p, 0, 1, siege));
    }
  }
}

/** Ruines et souches à la place de quelques arbres : la case bloque déjà le passage. */
const RUINES = ['colonne', 'souche', 'arche', 'colonne', 'souche', 'chargement'] as const;
const ruineEn = (i: number): string | null => {
  if (TERRAIN[i] !== SOL.arbre || bruit(i, 8, 75) > 0.15) return null;
  return RUINES[Math.floor(bruit(i, 9, 76) * RUINES.length)] ?? null;
};
/** Vrai si l'arbre de cette case laisse la place à une ruine. */
export const sansArbre = (i: number): boolean => ruineEn(i) !== null;

function surTerrain(sortie: Ornement[]): void {
  for (let i = 0; i < CASES * CASES; i++) {
    const p = { x: ((i % CASES) + 0.5) * CASE, y: (Math.floor(i / CASES) + 0.5) * CASE };
    const v = bruit(i, 10, 77);
    const ruine = ruineEn(i);
    if (ruine) sortie.push(pose(ruine, p, v * 6.28, 0.95 + v * 0.3));
    const s = TERRAIN[i];
    if ((s === SOL.mare && v > 0.45) || (s === SOL.eau && v > 0.93))
      sortie.push({ ...pose('nenuphars', p, v * 50, 0.9 + v * 0.4), hauteur: NIVEAU_EAU + 0.05 });
  }
}

function campements(sortie: Ornement[]): void {
  for (const [n, c] of CAMPS.entries()) {
    const cabane = cabaneCamp(c.pos);
    const vers = Math.atan2(c.pos.x - cabane.x, c.pos.y - cabane.y);
    const autour = (a: number, r: number): Vec => ({
      x: cabane.x + Math.sin(vers + a) * r,
      y: cabane.y + Math.cos(vers + a) * r,
    });
    sortie.push(pose('foyer', autour(0.75, 4.3), n));
    if (pre(autour(1.6, 5.2))) sortie.push(pose('tente', autour(1.6, 5.2), vers - 0.9, 1.05));
    if (pre(autour(-1.3, 3.9))) sortie.push(pose('chargement', autour(-1.3, 3.9), n * 1.7));
  }
}

/** La place centrale : rosace au sol, et vasques de feu entre les avenues. */
function places(sortie: Ornement[]): void {
  sortie.push({ ...pose('rosace', CENTRE), hauteur: hauteurSol(CENTRE.x, CENTRE.y) + 0.02 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    for (const e of [-0.3, 0.3]) {
      const p = { x: CENTRE.x + Math.sin(a + e) * 8.7, y: CENTRE.y + Math.cos(a + e) * 8.7 };
      if (solEn(p.x, p.y) !== SOL.eau) sortie.push(pose(e < 0 ? 'vasque' : 'colonne', p, a));
    }
  }
}

/** Un pont là où une avenue de bord franchit la rivière. */
function ponts(sortie: Ornement[]): void {
  for (const s of [0, 1] as const) {
    const { x } = positionQg(s);
    sortie.push({ ...pose('pont', { x, y: milieuRiviere(x) }), hauteur: 0 });
  }
}

/** Les feux qui crépitent : flammes et braises y montent quand on les voit. */
export const feux = (): readonly Ornement[] =>
  (allumes ??= ornements().filter((o) => o.id === 'foyer' || o.id === 'vasque'));
let allumes: readonly Ornement[] | null = null;

let faits: readonly Ornement[] | null = null;

export function ornements(): readonly Ornement[] {
  if (faits) return faits;
  const sortie: Ornement[] = [];
  ponts(sortie);
  places(sortie);
  for (const s of SIEGES) portes(s, sortie);
  troncons().forEach(([a, b], n) => avenue(a, b, n, sortie));
  campements(sortie);
  surTerrain(sortie);
  faits = sortie.filter(
    (o) => o.pos.x > 0 && o.pos.y > 0 && o.pos.x < TAILLE_CARTE && o.pos.y < TAILLE_CARTE,
  );
  return faits;
}
