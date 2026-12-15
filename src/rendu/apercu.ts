/* Aperçu d'une capacité tenue (bouton appuyé ou touche enfoncée) : sa zone au sol autour du héros, ou le
   couloir de son tir ou de sa ruée vers l'ennemi visé, comme dans les jeux d'arène. */
import { COULEURS } from '../donnees/equipes';
import { capaciteDe, visee } from '../simulation/capacites';
import type { Etat, Siege, Vec } from '../simulation/types';
import { versEcran, type Camera } from './iso';

const GRIS = '#c8ccd4';

function trace(ctx: CanvasRenderingContext2D, points: Vec[], couleur: string): void {
  ctx.beginPath();
  points.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.closePath();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = couleur;
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.setLineDash([10, 6]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = couleur;
  ctx.stroke();
}

/** Cercle au sol (projeté en ellipse) de rayon `r` mètres autour de `c`. */
function cercle(cam: Camera, c: Vec, r: number): Vec[] {
  return Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    return versEcran(cam, { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r });
  });
}

/** Couloir au sol de `depart` sur `longueur` mètres, de demi-largeur `l`. */
function couloir(cam: Camera, depart: Vec, d: Vec, longueur: number, l: number): Vec[] {
  const n = Math.hypot(d.x, d.y) || 1;
  const ux = d.x / n;
  const uy = d.y / n;
  const coins = [
    { x: depart.x - uy * l, y: depart.y + ux * l },
    { x: depart.x + ux * longueur - uy * l, y: depart.y + uy * longueur + ux * l },
    { x: depart.x + ux * longueur + uy * l, y: depart.y + uy * longueur - ux * l },
    { x: depart.x + uy * l, y: depart.y - ux * l },
  ];
  return coins.map((p) => versEcran(cam, p));
}

export function dessineApercu(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  etat: Etat,
  siege: Siege,
  numero: 0 | 1 | 2,
): void {
  const h = etat.heros.find((x) => x.siege === siege);
  if (!h || h.reapparition > 0) return;
  const c = capaciteDe(h, numero);
  const couleur = h.recharges[numero] > 0 ? GRIS : COULEURS[siege];
  ctx.save();
  if (c.genre === 'zone' || c.genre === 'soin') trace(ctx, cercle(cam, h.pos, c.rayon), couleur);
  else {
    const portee = c.genre === 'projectile' ? c.portee : c.distance;
    const d = visee(etat, h, portee);
    trace(ctx, couloir(cam, h.pos, d, portee, Math.max(0.6, c.rayon)), couleur);
    if (c.genre === 'ruee') {
      const n = Math.hypot(d.x, d.y) || 1;
      const bout = { x: h.pos.x + (d.x / n) * portee, y: h.pos.y + (d.y / n) * portee };
      trace(ctx, cercle(cam, bout, c.rayon), couleur);
    }
  }
  ctx.restore();
}

/** Ennemi désigné par le joueur : anneau rouge qui tourne à ses pieds et flèche au-dessus de lui. */
export function dessineCibleDesignee(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  etat: Etat,
  siege: Siege,
  temps: number,
): void {
  const id = etat.heros.find((x) => x.siege === siege)?.cible;
  if (id === null || id === undefined) return;
  const cible =
    etat.heros.find((x) => x.id === id && x.reapparition <= 0) ??
    etat.unites.find((x) => x.id === id) ??
    etat.batiments.find((x) => x.id === id);
  if (!cible) return;
  const r = 'type' in cible ? 2.6 : 1.5;
  ctx.save();
  ctx.setLineDash([12, 8]);
  ctx.lineDashOffset = -temps * 40;
  ctx.lineWidth = Math.max(3, cam.echelle * 0.16);
  ctx.strokeStyle = '#ff3c3c';
  const c = versEcran(cam, cible.pos);
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, r * cam.echelle, r * cam.echelle * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  const haut = versEcran(cam, cible.pos, ('type' in cible ? 6.5 : 5.6) + Math.sin(temps * 6) * 0.2);
  const t = Math.max(10, cam.echelle * 0.45);
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(haut.x - t, haut.y - t);
  ctx.lineTo(haut.x + t, haut.y - t);
  ctx.lineTo(haut.x, haut.y);
  ctx.closePath();
  ctx.fillStyle = '#ff3c3c';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(15,15,25,0.8)';
  ctx.stroke();
  ctx.restore();
}
