/* Les ponts de bois des sentiers sur la rivière : un tablier de planches peint à plat dans le sol
   (on marche dessus, rien ne passe « derrière »), seulement là où un sentier traverse vraiment l'eau,
   jamais sur les places pavées. */
import { bruit } from '../simulation/alea';
import { CENTRE, SIEGES, positionQg, troncons } from '../simulation/carte';
import {
  DEMI_RIVIERE,
  DEMI_ROUTE,
  RAYON_PLACE_CENTRE,
  RAYON_PLACE_QG,
  milieuRiviere,
} from '../simulation/terrain';
import type { Vec } from '../simulation/types';

/** Un pont : de `a` à `b` dans l'axe du sentier. */
export interface Pont {
  a: Vec;
  b: Vec;
}

const PAS_ECHANTILLON = 0.1;
/** Un passage plus court n'est qu'un bout de berge (au bord d'une place) : pas de pont. */
const LONGUEUR_MIN = 2;
/** Le tablier déborde sur chaque berge. */
const DEBORD = 1.4;
const LARGEUR = DEMI_ROUTE * 2 + 0.4;
const PLANCHE = 0.42;
const POTEAU = 1.7;
const BOIS = ['#a87b4b', '#9c6f42', '#b2875a', '#946a40'];
const TEINTES = { ombre: 'rgba(10,30,50,0.35)', joint: '#5c3f24', poutre: '#5a3d22', poteau: '#3f2a17' };

const PLACES = [
  { p: CENTRE, r: RAYON_PLACE_CENTRE },
  ...SIEGES.map((s) => ({ p: positionQg(s), r: RAYON_PLACE_QG })),
];
const surEau = (p: Vec): boolean =>
  Math.abs(p.y - milieuRiviere(p.x)) < DEMI_RIVIERE &&
  PLACES.every((l) => Math.hypot(p.x - l.p.x, p.y - l.p.y) > l.r);

/** Les passages des sentiers au-dessus de l'eau. */
export function ponts(): Pont[] {
  const liste: Pont[] = [];
  for (const [a, b] of troncons()) {
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    const point = (d: number): Vec => ({
      x: a.x + ((b.x - a.x) * d) / long,
      y: a.y + ((b.y - a.y) * d) / long,
    });
    let debut = -1;
    for (let d = 0; d <= long + PAS_ECHANTILLON; d += PAS_ECHANTILLON) {
      const dedans = d <= long && surEau(point(d));
      if (dedans && debut < 0) debut = d;
      if (!dedans && debut >= 0) {
        if (d - debut >= LONGUEUR_MIN)
          liste.push({ a: point(Math.max(0, debut - DEBORD)), b: point(Math.min(long, d + DEBORD)) });
        debut = -1;
      }
    }
  }
  return liste;
}

/** Dessine un pont dans le repère du sol (mètres). */
function dessinePont(ctx: CanvasRenderingContext2D, pont: Pont, n: number): void {
  const long = Math.hypot(pont.b.x - pont.a.x, pont.b.y - pont.a.y);
  ctx.save();
  ctx.translate(pont.a.x, pont.a.y);
  ctx.rotate(Math.atan2(pont.b.y - pont.a.y, pont.b.x - pont.a.x));
  const l = LARGEUR / 2;
  ctx.fillStyle = TEINTES.ombre;
  ctx.fillRect(0.5, -l + 0.6, long, LARGEUR);
  ctx.fillStyle = TEINTES.joint;
  ctx.fillRect(0, -l, long, LARGEUR);
  // planches en travers, chacune de sa teinte, légèrement décalées
  for (let x = 0, i = 0; x < long; x += PLANCHE, i++) {
    const decale = (bruit(i, n, 61) - 0.5) * 0.25;
    ctx.fillStyle = BOIS[Math.floor(bruit(i, n, 62) * BOIS.length)] ?? '#a87b4b';
    ctx.fillRect(x, -l + 0.3 + decale, PLANCHE - 0.06, LARGEUR - 0.6);
  }
  // poutres de rive et poteaux des garde-corps
  ctx.fillStyle = TEINTES.poutre;
  ctx.fillRect(0, -l - 0.1, long, 0.4);
  ctx.fillRect(0, l - 0.3, long, 0.4);
  ctx.fillStyle = TEINTES.poteau;
  for (let x = 0.2; x < long; x += POTEAU) {
    ctx.fillRect(x, -l - 0.25, 0.45, 0.6);
    ctx.fillRect(x, l - 0.35, 0.45, 0.6);
  }
  ctx.restore();
}

/** Tous les ponts de la carte, dans le repère du sol. */
export function dessinePonts(ctx: CanvasRenderingContext2D): void {
  ponts().forEach((p, i) => dessinePont(ctx, p, i));
}
