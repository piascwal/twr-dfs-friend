/* Ce qu'on trouve entre les avenues, en plus des camps : la scène des mascottes géantes, les plantes à
   cueillir, les touffes de hautes herbes (on s'y cache) et les mares entourées de marécage. Tout est fixe
   (le même à chaque partie) et symétrique d'un coin à l'autre autant que possible. */
import { autourDuQg, distance, SIEGES, surPlan } from './carte';
import type { Etat, Heros, Siege, SortePlante, Vec } from './types';

/** Les deux scènes où apparaissent les mascottes, symétriques par rapport au centre (au sud-est et au
    nord-ouest de la rivière) : la mascotte change de scène à chaque fois, pour ne favoriser personne. */
export const SCENES_MASCOTTE: readonly Vec[] = [surPlan(80, 71), surPlan(40, 49)];
/** La scène où se tient (ou arrivera) la mascotte. */
export const sceneDe = (etat: Etat): Vec => SCENES_MASCOTTE[etat.mascotte.scene] ?? SCENES_MASCOTTE[0]!;
/** Rayon plein de la scène (on ne la traverse pas). */
export const RAYON_SCENE = 2.4;

/** Fontaines de soin : deux par coin, à l'écart des avenues de bord, derrière les tours avancées. */
const FONTAINES_LOCALES: readonly Vec[] = [
  { x: 42, y: -11 },
  { x: -11, y: 42 },
];
export const LIEUX_FONTAINES: readonly Vec[] = SIEGES.flatMap((s) => autourDuQg(s, FONTAINES_LOCALES));
/** Rayon plein du bassin (on s'y tient autour). */
export const RAYON_BASSIN = 1.1;

/** Plantes : deux par zone entre les avenues, sortes en alternance. */
export const LIEUX_PLANTES: readonly { pos: Vec; sorte: SortePlante }[] = [
  { pos: surPlan(48, 36), sorte: 'soin' },
  { pos: surPlan(72, 36), sorte: 'phare' },
  { pos: surPlan(48, 84), sorte: 'phare' },
  { pos: surPlan(72, 84), sorte: 'soin' },
  { pos: surPlan(46, 42), sorte: 'petard' },
  { pos: surPlan(22, 78), sorte: 'soin' },
  { pos: surPlan(100, 44), sorte: 'soin' },
  { pos: surPlan(100, 68), sorte: 'petard' },
];

/** Touffes de hautes herbes : un héros caché dedans est invisible pour les autres équipes. */
export const HERBES: readonly { pos: Vec; rayon: number; sorte: number }[] = [
  { pos: surPlan(40, 22), rayon: 3, sorte: 0 },
  { pos: surPlan(80, 22), rayon: 3, sorte: 2 },
  { pos: surPlan(40, 98), rayon: 3, sorte: 2 },
  { pos: surPlan(80, 98), rayon: 3, sorte: 0 },
  { pos: surPlan(20, 70), rayon: 3, sorte: 1 },
  { pos: surPlan(100, 50), rayon: 3, sorte: 1 },
  { pos: surPlan(60, 46), rayon: 2.6, sorte: 2 },
  { pos: surPlan(60, 74), rayon: 2.6, sorte: 2 },
];

/** Mares : de l'eau (on ne la traverse pas) entourée d'une ceinture de marécage (on y avance lentement). */
export const MARES: readonly { pos: Vec; eau: number; marais: number }[] = [
  { pos: surPlan(60, 22), eau: 2.2, marais: 4.6 },
  { pos: surPlan(60, 98), eau: 2.2, marais: 4.6 },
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
