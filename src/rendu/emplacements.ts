/* Les emplacements de construction du quartier : contour au sol et pastille « + » quand on peut y
   construire, compte à rebours sur les gravats pendant le déblaiement. */
import { RUINES } from '../donnees/reglages';
import { positionsEmplacements } from '../simulation/carte';
import { batimentSur, joueurDe } from '../simulation/etat';
import type { Etat, Siege, Vec } from '../simulation/types';
import { trace } from '../ui/icones';
import { versEcran, type Camera } from './iso';

export function emplacements(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  etat: Etat,
  siege: Siege,
  emplacementChoisi: number | null,
): void {
  const j = joueurDe(etat, siege);
  positionsEmplacements(siege).forEach((p, i) => {
    if (!j || batimentSur(etat, siege, i)) return;
    const reste = j.deblaiement[i] ?? 0;
    if (reste > 0) {
      pastilleDeblaiement(ctx, versEcran(cam, p), cam.echelle * 1.4, reste);
      return;
    }
    const choisi = emplacementChoisi === i;
    const r = 1.8;
    const coins = [
      { x: p.x - r, y: p.y - r },
      { x: p.x + r, y: p.y - r },
      { x: p.x + r, y: p.y + r },
      { x: p.x - r, y: p.y + r },
    ].map((q) => versEcran(cam, q));
    ctx.beginPath();
    coins.forEach((c, k) => (k ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y)));
    ctx.closePath();
    ctx.fillStyle = choisi ? 'rgba(111,217,74,0.4)' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = choisi ? '#a6f265' : 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    // pastille « + » : on touche l'emplacement pour y construire
    const c = versEcran(cam, p);
    const t = cam.echelle * 1.4;
    pastillePlus(ctx, c, t, choisi);
  });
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
function pastilleDeblaiement(ctx: CanvasRenderingContext2D, c: Vec, t: number, reste: number): void {
  const r = t * 0.62;
  const fait = 1 - reste / RUINES.deblaiement;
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
  ctx.fillText(String(Math.ceil(reste)), c.x, c.y + 1);
}
