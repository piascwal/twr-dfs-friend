/* Ce qu'on trouve entre les avenues, en plus des camps : la scène des mascottes géantes, les plantes à
   cueillir, les touffes de hautes herbes (on s'y cache) et les mares entourées de marécage. Tout est fixe
   (le même à chaque partie) et symétrique d'un coin à l'autre autant que possible. */
import { TAILLE_CARTE } from '../donnees/reglages';
import { distance } from './carte';
import type { Etat, Heros, Siege, SortePlante, Vec } from './types';

const T = TAILLE_CARTE;

/** La scène où apparaissent les mascottes, au sud de la rivière, entre deux avenues. */
export const SCENE_MASCOTTE: Vec = { x: 80, y: 71 };
/** Rayon plein de la scène (on ne la traverse pas). */
export const RAYON_SCENE = 2.4;

/** Plantes : deux par zone entre les avenues, sortes en alternance. */
export const LIEUX_PLANTES: readonly { pos: Vec; sorte: SortePlante }[] = [
  { pos: { x: 48, y: 36 }, sorte: 'soin' },
  { pos: { x: 72, y: 36 }, sorte: 'phare' },
  { pos: { x: 48, y: T - 36 }, sorte: 'phare' },
  { pos: { x: 72, y: T - 36 }, sorte: 'soin' },
  { pos: { x: 38, y: 50 }, sorte: 'petard' },
  { pos: { x: 22, y: 84 }, sorte: 'soin' },
  { pos: { x: 100, y: 44 }, sorte: 'soin' },
  { pos: { x: 100, y: 68 }, sorte: 'petard' },
];

/** Touffes de hautes herbes : un héros caché dedans est invisible pour les autres équipes. */
export const HERBES: readonly { pos: Vec; rayon: number; sorte: number }[] = [
  { pos: { x: 40, y: 22 }, rayon: 3, sorte: 0 },
  { pos: { x: 80, y: 22 }, rayon: 3, sorte: 2 },
  { pos: { x: 40, y: T - 22 }, rayon: 3, sorte: 2 },
  { pos: { x: 80, y: T - 22 }, rayon: 3, sorte: 0 },
  { pos: { x: 20, y: 70 }, rayon: 3, sorte: 1 },
  { pos: { x: T - 20, y: T - 70 }, rayon: 3, sorte: 1 },
  { pos: { x: 60, y: 46 }, rayon: 2.6, sorte: 2 },
  { pos: { x: 60, y: 74 }, rayon: 2.6, sorte: 2 },
];

/** Mares : de l'eau (on ne la traverse pas) entourée d'une ceinture de marécage (on y avance lentement). */
export const MARES: readonly { pos: Vec; eau: number; marais: number }[] = [
  { pos: { x: 60, y: 22 }, eau: 2.2, marais: 4.6 },
  { pos: { x: 60, y: T - 22 }, eau: 2.2, marais: 4.6 },
];

/** La touffe d'herbes qui contient ce point, ou -1. */
export const herbeEn = (p: Vec): number => HERBES.findIndex((h) => distance(p, h.pos) < h.rayon);

/** Un héros caché dans les hautes herbes, que l'équipe `siege` ne voit pas (sauf si elle y est aussi). */
export function cachePour(etat: Etat, h: Heros, siege: Siege): boolean {
  if (h.siege === siege) return false;
  const i = herbeEn(h.pos);
  if (i < 0) return false;
  return !etat.heros.some(
    (x) => x.siege === siege && x.reapparition <= 0 && (herbeEn(x.pos) === i || distance(x.pos, h.pos) < 2),
  );
}
