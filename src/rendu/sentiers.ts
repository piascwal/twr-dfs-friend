/* Les avenues dessinées comme des sentiers de forêt : une bande de sous-bois sombre sur les bords, puis la
   terre du sentier aux bords irréguliers (texture « Sentier » de la banque, ou « Terre » en attendant). */
import { bruit } from '../simulation/alea';
import { DEMI_ROUTE } from '../simulation/terrain';
import { troncons } from '../simulation/carte';
import type { Vec } from '../simulation/types';
import { TEXTURE, motif, type Textures } from './textures-sol';

/** Pas entre deux points du bord, en mètres, et écart maximal du bord autour de sa ligne. */
const PAS = 1.2;
const ONDULATION = 0.45;
/** Largeur de la bande de sous-bois de chaque côté du sentier, en mètres. */
const SOUS_BOIS = 1.6;

const TEINTES = { terre: '#9b7651', sousBois: 'rgb(38, 62, 28)' };

/** Un bord du sentier : décalé de `demi` mètres sur le côté, avec une ondulation tirée du bruit. */
function bord(a: Vec, b: Vec, demi: number, graine: number): Vec[] {
  const long = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / long;
  const uy = (b.y - a.y) / long;
  const n = Math.max(2, Math.ceil(long / PAS));
  const points: Vec[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * long;
    // les extrémités restent droites pour se raccorder aux places et aux autres tronçons
    const amorti = Math.min(1, t / 3, (long - t) / 3);
    const ecart = demi + (bruit(i, graine, 61) - 0.5) * 2 * ONDULATION * Math.sign(demi) * amorti;
    points.push({ x: a.x + ux * t - uy * ecart, y: a.y + uy * t + ux * ecart });
  }
  return points;
}

/** Contour fermé lissé : on passe par le milieu de chaque côté, les points servent de poignées. */
function courbe(ctx: CanvasRenderingContext2D, points: readonly Vec[]): void {
  ctx.beginPath();
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length] ?? p;
    const milieu = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    if (i === 0) ctx.moveTo(milieu.x, milieu.y);
    else ctx.quadraticCurveTo(p.x, p.y, milieu.x, milieu.y);
  });
  ctx.closePath();
}

/** Remplit la bande entre les deux bords de chaque tronçon. */
function bande(ctx: CanvasRenderingContext2D, demi: number, remplissage: string | CanvasPattern): void {
  ctx.fillStyle = remplissage;
  troncons().forEach(([a, b], k) => {
    const gauche = bord(a, b, demi, k * 2);
    const droite = bord(a, b, -demi, k * 2 + 1).reverse();
    courbe(ctx, [...gauche, ...droite]);
    ctx.fill();
    // les jonctions entre tronçons sont arrondies
    for (const p of [a, b]) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, demi, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** La texture voulue (ou sa remplaçante), sinon la teinte `secours` sans textures. */
function texture(ctx: CanvasRenderingContext2D, t: Textures | null, i: number, secours: string) {
  return t ? motif(ctx, t, i) : secours;
}

/** Les sentiers : sous-bois fondu sur les bords (plusieurs passes de plus en plus étroites) puis terre battue. */
export function sentiers(ctx: CanvasRenderingContext2D, t: Textures | null): void {
  const sousBois = t?.[TEXTURE.sousBois] ? motif(ctx, t, TEXTURE.sousBois) : TEINTES.sousBois;
  ctx.save();
  // sans sa texture, le sous-bois est une ombre verte
  ctx.globalAlpha = t?.[TEXTURE.sousBois] ? 0.35 : 0.4;
  for (const part of [1, 0.66, 0.33]) bande(ctx, DEMI_ROUTE + SOUS_BOIS * part, sousBois);
  ctx.restore();
  bande(ctx, DEMI_ROUTE, texture(ctx, t, TEXTURE.sentier, TEINTES.terre));
}
