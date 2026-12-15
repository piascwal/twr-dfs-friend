/* Petits objets de décor semés sur l'herbe pour densifier la carte (banque : quartiers/ catégorie décor) :
   arbres, souches et fougères le long des sentiers, roseaux au bord de l'eau, fontaine et fête près des places,
   fleurs, rochers et buissons ailleurs. Rien n'est dessiné tant que l'image n'est pas dans la banque. */
import { CASE, TAILLE_CARTE } from '../donnees/reglages';
import { bruit } from '../simulation/alea';
import {
  ANTENNES,
  CAMPS,
  cabaneCamp,
  CENTRE,
  NB_ROUTES,
  POINTS_COLIS,
  SIEGES,
  distance,
  positionQg,
  positionTour,
  positionsEmplacements,
} from '../simulation/carte';
import { CASES, SOL, TERRAIN, type Sol } from '../simulation/terrain';
import type { Vec } from '../simulation/types';
import { versEcran, visible, type Camera } from './iso';
import { imageQuartier, type Ressources } from './ressources';

export interface ObjetDecor {
  pos: Vec;
  id: string;
  variante: number;
  /** Largeur au sol, en mètres. */
  largeur: number;
}

type Contexte = 'rue' | 'eau' | 'place' | 'nature';

/** Ce qu'on peut poser selon l'endroit : [élément, variante, largeur en mètres]. */
const CHOIX: Record<Contexte, readonly (readonly [string, number, number])[]> = {
  // les avenues sont des sentiers de forêt : arbres, fougères et souches sur leurs bords
  rue: [
    ['foret', 0, 3.4],
    ['foret', 1, 3],
    ['foret', 2, 3.2],
    ['foret', 3, 1.4],
    ['foret', 4, 1.4],
    ['foret', 5, 2.6],
    ['vegetation', 0, 3],
    ['vegetation', 1, 2.6],
    ['vegetation', 2, 1.8],
    ['rochers', 1, 1.4],
  ],
  eau: [
    ['bord-de-l-eau', 0, 1.8],
    ['bord-de-l-eau', 0, 1.8],
    ['bord-de-l-eau', 2, 2.6],
    ['fleurs', 1, 1.6],
  ],
  place: [
    ['fete', 0, 3],
    ['fete', 1, 1.6],
    ['fete', 2, 1.8],
    ['fete', 3, 2],
    ['place', 2, 2.2],
    ['place', 3, 3.2],
    ['mobilier', 0, 1.1],
    ['mobilier', 1, 2],
    ['mobilier', 2, 1],
  ],
  nature: [
    ['fleurs', 0, 1.8],
    ['fleurs', 1, 1.6],
    ['fleurs', 2, 2.6],
    ['fleurs', 3, 1],
    ['rochers', 0, 2],
    ['rochers', 1, 1.4],
    ['rochers', 2, 1.4],
    ['rochers', 3, 2.2],
    ['vegetation', 2, 1.8],
  ],
};

/** Part des cases d'herbe qui reçoivent un objet, selon l'endroit. */
const DENSITE: Record<Contexte, number> = { rue: 0.4, eau: 0.5, place: 0.35, nature: 0.2 };

const solDe = (cx: number, cy: number): Sol =>
  cx < 0 || cy < 0 || cx >= CASES || cy >= CASES
    ? SOL.roche
    : ((TERRAIN[cy * CASES + cx] ?? SOL.herbe) as Sol);

const vert = (s: Sol): boolean => s === SOL.herbe || s === SOL.fleurs;

/** Le sol le plus proche autour d'une case (à 2 cases au plus) qui donne son ambiance à l'objet. */
function contexte(cx: number, cy: number): Contexte | null {
  const autour = new Set<Sol>();
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) if (!vert(solDe(cx + dx, cy + dy))) return null;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) autour.add(solDe(cx + dx, cy + dy));
  if (autour.has(SOL.eau) || autour.has(SOL.mare) || autour.has(SOL.marais)) return 'eau';
  if (autour.has(SOL.place)) return 'place';
  if (autour.has(SOL.route) || autour.has(SOL.pont)) return 'rue';
  return 'nature';
}

/** Les endroits à garder libres : emplacements, QG, tours, camps, antennes, colis. */
const RESERVES: readonly (readonly [Vec, number])[] = [
  ...SIEGES.flatMap((s) => positionsEmplacements(s).map((p) => [p, 4] as const)),
  ...SIEGES.map((s) => [positionQg(s), 9] as const),
  ...SIEGES.flatMap((s) => Array.from({ length: NB_ROUTES }, (_, r) => [positionTour(s, r, 0), 4] as const)),
  ...CAMPS.map((c) => [c.pos, 7] as const),
  ...CAMPS.map((c) => [cabaneCamp(c.pos), 4] as const),
  ...ANTENNES.map((p) => [p, 4] as const),
  ...POINTS_COLIS.map((p) => [p, 3] as const),
  [CENTRE, 10],
];

const libre = (p: Vec): boolean =>
  RESERVES.every(([q, r]) => distance(p, q) > r) &&
  Math.min(p.x, p.y, TAILLE_CARTE - p.x, TAILLE_CARTE - p.y) > 2 * CASE;

/** Tous les petits objets de la carte (fixes, les mêmes pour tous les joueurs). */
export function placeObjets(): ObjetDecor[] {
  const liste: ObjetDecor[] = [];
  for (let cy = 0; cy < CASES; cy++)
    for (let cx = 0; cx < CASES; cx++) {
      const c = contexte(cx, cy);
      if (!c || bruit(cx, cy, 21) > DENSITE[c]) continue;
      const pos = {
        x: (cx + 0.3 + bruit(cx, cy, 22) * 0.4) * CASE,
        y: (cy + 0.3 + bruit(cx, cy, 23) * 0.4) * CASE,
      };
      if (!libre(pos)) continue;
      const choix = CHOIX[c];
      const [id, variante, largeur] = choix[Math.floor(bruit(cx, cy, 24) * choix.length)] ?? choix[0]!;
      liste.push({ pos, id, variante, largeur });
    }
  return liste;
}

/** Image de la banque posée au sol (sa base à 90 % de la hauteur de l'image, comme le demande la fiche). */
export function dessineObjet(ctx: CanvasRenderingContext2D, cam: Camera, o: ObjetDecor, r: Ressources): void {
  if (!visible(cam, o.pos, 4)) return;
  const img = imageQuartier(r, o.id, o.variante);
  // pas d'image plus basse en secours : ce serait un autre objet
  if (!img || (r.quartiers.get(o.id) ?? [])[o.variante] !== img) return;
  const pied = versEcran(cam, o.pos);
  // le sujet occupe environ 60 % de la largeur de l'image
  const largeur = (o.largeur * cam.echelle) / 0.6;
  const hauteur = (largeur * img.naturalHeight) / img.naturalWidth;
  ctx.drawImage(img, pied.x - largeur / 2, pied.y - hauteur * 0.9, largeur, hauteur);
}
