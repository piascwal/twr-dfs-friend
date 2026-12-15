/* Ce qu'on trouve entre les avenues : touffes de hautes herbes (transparentes quand son héros est dedans),
   plantes à cueillir et scène des mascottes. Images de la banque, sinon un dessin simple en secours. */
import { HERBES, SCENES_MASCOTTE, herbeEn, sceneDe } from '../simulation/lieux';
import type { Etat, Plante, Siege } from '../simulation/types';
import { versEcran, type Camera } from './iso';
import { imageQuartier, type Ressources } from './ressources';

const SORTES_PLANTES = ['soin', 'phare', 'petard'] as const;
const TEINTES_PLANTES = { soin: '#ff6f91', phare: '#ffd23d', petard: '#ff8a3d' };
const TEINTES_HERBES = ['#7fae4a', '#5f8f3c', '#8d6fd1'];

/** Pose une image au sol : `largeur` en mètres, sa base à `pied` (part de la hauteur de l'image). */
function poseAuSol(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  img: HTMLImageElement,
  pos: { x: number; y: number },
  largeur: number,
  pied: number,
): void {
  const p = versEcran(cam, pos);
  const l = largeur * cam.echelle;
  const h = (l * img.naturalHeight) / img.naturalWidth;
  ctx.drawImage(img, p.x - l / 2, p.y - h * pied, l, h);
}

export function dessineHerbe(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  etat: Etat,
  siege: Siege,
  i: number,
  r: Ressources,
): void {
  const herbe = HERBES[i];
  if (!herbe) return;
  const dedans = etat.heros.some((h) => h.siege === siege && h.reapparition <= 0 && herbeEn(h.pos) === i);
  ctx.save();
  ctx.globalAlpha = dedans ? 0.5 : 1;
  const img = imageQuartier(r, 'hautes-herbes', herbe.sorte);
  // la touffe en losange occupe 80 % de la largeur de l'image, sa pointe basse à 92 % de la hauteur
  if (img) poseAuSol(ctx, cam, img, herbe.pos, (herbe.rayon * 2 * 1.45) / 0.8, 0.82);
  else touffe(ctx, cam, herbe.pos, herbe.rayon, TEINTES_HERBES[herbe.sorte] ?? '#7fae4a');
  ctx.restore();
}

/** Secours : des brins dressés répartis sur la zone. */
function touffe(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  pos: { x: number; y: number },
  rayon: number,
  c: string,
) {
  ctx.strokeStyle = c;
  ctx.lineWidth = Math.max(1, cam.echelle * 0.12);
  for (let k = 0; k < 40; k++) {
    const a = k * 2.4;
    const d = rayon * Math.sqrt((k + 0.5) / 40);
    const p = versEcran(cam, { x: pos.x + Math.cos(a) * d, y: pos.y + Math.sin(a) * d });
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.sin(a) * cam.echelle * 0.2, p.y - cam.echelle * 1.4);
    ctx.stroke();
  }
}

export function dessinePlante(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  p: Plante,
  r: Ressources,
  temps: number,
): void {
  const variante = SORTES_PLANTES.indexOf(p.sorte) * 2 + (p.repousse > 0 ? 1 : 0);
  const img = imageQuartier(r, 'plantes', variante);
  if (img && (r.quartiers.get('plantes') ?? [])[variante] === img) {
    poseAuSol(ctx, cam, img, p.pos, 2.4 / 0.55, 0.9);
    return;
  }
  const c = versEcran(cam, p.pos);
  const mure = p.repousse <= 0;
  const e = cam.echelle * (mure ? 0.6 + Math.sin(temps * 3) * 0.05 : 0.3);
  ctx.fillStyle = '#3f7a33';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y - e * 0.4, e * 1.1, e * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!mure) return;
  ctx.fillStyle = TEINTES_PLANTES[p.sorte];
  ctx.strokeStyle = '#140c26';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(c.x, c.y - e * 1.1, e * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export function dessineSceneMascotte(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  etat: Etat,
  index: number,
  r: Ressources,
): void {
  const scene = SCENES_MASCOTTE[index] ?? sceneDe(etat);
  const presente = index === etat.mascotte.scene && etat.unites.some((u) => u.genre === 'mascotte');
  const img = imageQuartier(r, 'scene-mascotte', presente ? 0 : 1);
  // la dalle occupe 70 % de la largeur de l'image, sa pointe basse à 92 % de la hauteur
  if (img) return poseAuSol(ctx, cam, img, scene, 6 / 0.7, 0.85);
  const p = versEcran(cam, scene);
  const l = cam.echelle * 3.2;
  ctx.fillStyle = '#8a5a35';
  ctx.strokeStyle = '#140c26';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - l * 0.9);
  ctx.lineTo(p.x + l, p.y - l * 0.4);
  ctx.lineTo(p.x, p.y + l * 0.1);
  ctx.lineTo(p.x - l, p.y - l * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = presente ? '#ff7ab8' : '#6b5a7a';
  ctx.fillRect(p.x - l * 0.7, p.y - l * 1.6, l * 1.4, l * 0.25);
}
