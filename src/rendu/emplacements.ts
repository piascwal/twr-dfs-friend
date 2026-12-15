/* Les emplacements de construction du quartier : contour au sol et pastille « + » quand on peut y
   construire, compte à rebours sur les gravats pendant le déblaiement. */
import { BATIMENTS, RAYON_TAILLE } from '../donnees/batiments';
import { RUINES, TOURS } from '../donnees/reglages';
import { positionsEmplacements } from '../simulation/carte';
import { batimentSur, joueurDe } from '../simulation/etat';
import type { Etat, Siege, Vec } from '../simulation/types';
import { trace } from '../ui/icones';
import { versEcran, type Camera } from './iso';

/** Taille de la pastille « + » en mètres à l'écran (sert aussi à viser au toucher). */
export const TAILLE_PASTILLE = 1.4;
/** Durée de l'onde de sélection (s). */
const ONDE_SELECTION = 0.35;

/** Sélection en cours : emplacement ou bâtiment dont la fiche est ouverte, et l'instant du toucher. */
export interface Selection {
  emplacement: number | null;
  batiment: number | null;
  depuis: number;
}

/** Ce qui se dessine pour chaque emplacement libre de ce joueur (position, déblaiement restant). */
function libres(etat: Etat, siege: Siege): { p: Vec; i: number; reste: number }[] {
  const j = joueurDe(etat, siege);
  if (!j) return [];
  return positionsEmplacements(siege)
    .map((p, i) => ({ p, i, reste: j.deblaiement[i] ?? 0 }))
    .filter(({ i }) => !batimentSur(etat, siege, i));
}

/** Losange au sol d'un emplacement (demi-côté r, en mètres). */
function losange(ctx: CanvasRenderingContext2D, cam: Camera, p: Vec, r: number): void {
  const coins = [
    { x: p.x - r, y: p.y - r },
    { x: p.x + r, y: p.y - r },
    { x: p.x + r, y: p.y + r },
    { x: p.x - r, y: p.y + r },
  ].map((q) => versEcran(cam, q));
  ctx.beginPath();
  coins.forEach((c, k) => (k ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y)));
  ctx.closePath();
}

/** Au sol, sous tout le reste : contour des emplacements libres et halo de la sélection. */
export function emplacementsAuSol(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  etat: Etat,
  siege: Siege,
  sel: Selection,
  temps: number,
): void {
  for (const { p, i, reste } of libres(etat, siege)) {
    if (reste > 0) continue;
    const choisi = sel.emplacement === i;
    losange(ctx, cam, p, 1.8);
    ctx.fillStyle = choisi ? 'rgba(111,217,74,0.45)' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = choisi ? '#a6f265' : 'rgba(255,255,255,0.7)';
    ctx.lineWidth = choisi ? 3 : 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const b = sel.batiment === null ? undefined : etat.batiments.find((x) => x.id === sel.batiment);
  if (b)
    halo(
      ctx,
      cam,
      b.pos,
      b.type === 'tour' ? TOURS.rayon : RAYON_TAILLE[BATIMENTS[b.type].taille],
      temps - sel.depuis,
    );
  const e = sel.emplacement === null ? undefined : positionsEmplacements(siege)[sel.emplacement];
  if (e) halo(ctx, cam, e, 1.8, temps - sel.depuis);
}

/** Halo de sélection au pied de ce qu'on a touché : une onde vive au toucher, puis un contour qui respire. */
function halo(ctx: CanvasRenderingContext2D, cam: Camera, p: Vec, r: number, age: number): void {
  const onde = Math.min(1, age / ONDE_SELECTION);
  ctx.save();
  if (onde < 1) {
    losange(ctx, cam, p, r * (1 + onde * 0.6));
    ctx.globalAlpha = 1 - onde;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  losange(ctx, cam, p, r + 0.2);
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(age * 5);
  ctx.strokeStyle = '#a6f265';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** Par-dessus les bâtiments : pastilles « + » (jamais cachées par un bâtiment devant) et déblaiements. */
export function pastillesEmplacements(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  etat: Etat,
  siege: Siege,
  sel: Selection,
): void {
  for (const { p, i, reste } of libres(etat, siege)) {
    const c = versEcran(cam, p);
    const t = cam.echelle * TAILLE_PASTILLE;
    if (reste > 0) pastilleDeblaiement(ctx, c, t, reste);
    else pastillePlus(ctx, c, t, sel.emplacement === i);
  }
}

/** Pastille « + » d'un emplacement libre : bouton de jeu vert, contour sombre, reflet et tranche. */
function pastillePlus(ctx: CanvasRenderingContext2D, c: Vec, t: number, choisi: boolean): void {
  const r = t * 0.62;
  const chemin = (dy: number): void => {
    ctx.beginPath();
    ctx.roundRect(c.x - r, c.y - r + dy, r * 2, r * 2, r * 0.35);
  };
  ctx.fillStyle = '#140c26';
  chemin(t * 0.12);
  ctx.fill();
  const g = ctx.createLinearGradient(0, c.y - r, 0, c.y + r);
  g.addColorStop(0, choisi ? '#d4ff9e' : '#a6f265');
  g.addColorStop(0.5, '#5fcf45');
  g.addColorStop(0.52, '#45b93c');
  g.addColorStop(1, '#2f9e35');
  chemin(0);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = Math.max(2, t * 0.1);
  ctx.strokeStyle = '#140c26';
  ctx.stroke();
  ctx.save();
  ctx.translate(c.x - t / 2, c.y - t / 2);
  ctx.scale(t / 24, t / 24);
  ctx.fillStyle = '#140c26';
  ctx.translate(0, 1.5);
  ctx.fill(trace('plus'));
  ctx.translate(0, -1.5);
  ctx.fillStyle = '#fff';
  ctx.fill(trace('plus'));
  ctx.restore();
}

/** Gravats en cours de déblaiement : cadran sombre qui se remplit, secondes restantes au centre. */
const pastilleDeblaiement = (ctx: CanvasRenderingContext2D, c: Vec, t: number, reste: number): void =>
  cadran(ctx, c, t, reste, RUINES.deblaiement);

/** Compte à rebours : cadran sombre qui se remplit, secondes restantes au centre (`t` : taille en pixels). */
export function cadran(ctx: CanvasRenderingContext2D, c: Vec, t: number, reste: number, total: number): void {
  const r = t * 0.62;
  const fait = 1 - reste / total;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,12,38,0.78)';
  ctx.fill();
  ctx.lineWidth = Math.max(2, t * 0.1);
  ctx.strokeStyle = '#140c26';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * 0.8, -Math.PI / 2, -Math.PI / 2 + fait * Math.PI * 2);
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = Math.max(2, t * 0.12);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${Math.round(t * 0.5)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const texte =
    reste >= 60
      ? `${Math.floor(reste / 60)}:${String(Math.floor(reste % 60)).padStart(2, '0')}`
      : String(Math.ceil(reste));
  ctx.font = `900 ${Math.round(t * (reste >= 60 ? 0.36 : 0.5))}px system-ui, sans-serif`;
  ctx.fillText(texte, c.x, c.y + 1);
}
