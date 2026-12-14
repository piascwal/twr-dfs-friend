/* Effets et repères : projectiles, éclats (impact, explosion, soin, montée de niveau, onde), barres de
   vie, colis, antennes et camps. Images de la banque quand elles existent (quartiers/effet-*). */
import { COULEURS } from '../donnees/equipes';
import type { Antenne, CampNeutre, Coffre, Eclat, Projectile, Vec } from '../simulation/types';
import { trace } from '../ui/icones';
import { decale, versEcran, type Camera } from './iso';
import { imageQuartier, type Ressources } from './ressources';

const IMAGES_ECLATS: Record<Eclat['genre'], string> = {
  impact: 'effet-impact',
  explosion: 'effet-explosion',
  soin: 'effet-soin',
  niveau: 'effet-niveau',
  onde: 'effet-onde',
};

export function dessineProjectile(ctx: CanvasRenderingContext2D, cam: Camera, p: Projectile): void {
  const c = versEcran(cam, p.pos, 1.2);
  const l = Math.hypot(p.vitesse.x, p.vitesse.y) || 1;
  const queue = versEcran(
    cam,
    { x: p.pos.x - (p.vitesse.x / l) * 1.2, y: p.pos.y - (p.vitesse.y / l) * 1.2 },
    1.2,
  );
  const r = Math.max(3, p.rayon * cam.echelle * 0.5);
  ctx.strokeStyle = p.couleur;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = r;
  ctx.beginPath();
  ctx.moveTo(queue.x, queue.y);
  ctx.lineTo(c.x, c.y);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // une petite boule de confettis multicolores
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + p.pos.x;
    ctx.fillStyle = CONFETTIS[i % CONFETTIS.length]!;
    ctx.fillRect(c.x + Math.cos(a) * r * 0.5 - 2, c.y + Math.sin(a) * r * 0.5 - 2, 4, 4);
  }
}

const CONFETTIS = ['#ff5fa2', '#ffd23d', '#5fd3ff', '#7dff8a', '#c08bff', '#ffffff'];

/** Une gerbe de confettis qui s'ouvre (jamais de fumée ni d'explosion). */
function gerbe(
  ctx: CanvasRenderingContext2D,
  c: Vec,
  r: number,
  t: number,
  nombre: number,
  couleur: string,
): void {
  for (let i = 0; i < nombre; i++) {
    const a = (i / nombre) * Math.PI * 2 + i;
    const d = r * (0.2 + t * (0.6 + (i % 3) * 0.2));
    ctx.fillStyle = i % 4 === 0 ? couleur : CONFETTIS[i % CONFETTIS.length]!;
    const taille = 3 + (i % 3);
    ctx.fillRect(
      c.x + Math.cos(a) * d,
      c.y + Math.sin(a) * d * 0.6 - t * r * 0.3 + t * t * r * 0.4,
      taille,
      taille * 0.6,
    );
  }
}

function ellipse(ctx: CanvasRenderingContext2D, c: Vec, rx: number, ry: number): void {
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
}

function dessin(ctx: CanvasRenderingContext2D, cam: Camera, e: Eclat, t: number): void {
  const c = versEcran(cam, e.pos);
  const r = e.rayon * cam.echelle;
  ctx.globalAlpha = 1 - t;
  if (e.genre === 'onde') {
    ctx.strokeStyle = e.couleur;
    ctx.lineWidth = 3;
    ellipse(ctx, c, r * (0.3 + t * 0.7), r * (0.3 + t * 0.7) * 0.5);
    ctx.stroke();
  } else if (e.genre === 'explosion') {
    gerbe(ctx, { x: c.x, y: c.y - r * 0.4 }, r, t, 22, e.couleur);
  } else if (e.genre === 'soin' || e.genre === 'niveau') {
    ctx.fillStyle = e.genre === 'soin' ? '#7dffa0' : '#ffd23d';
    for (let i = 0; i < 5; i++) {
      const x = c.x + Math.sin(i * 2.4) * r * 0.6;
      const y = c.y - t * cam.echelle * 2.5 - (i % 2) * cam.echelle * 0.6;
      ctx.fillRect(x - 4, y - 1.5, 8, 3);
      ctx.fillRect(x - 1.5, y - 4, 3, 8);
    }
  } else gerbe(ctx, { x: c.x, y: c.y - cam.echelle }, Math.max(r, cam.echelle), t, 8, e.couleur);
  ctx.globalAlpha = 1;
}

export function dessineEclat(ctx: CanvasRenderingContext2D, cam: Camera, e: Eclat, r: Ressources): void {
  const t = 1 - e.duree / e.dureeMax;
  const images = r.quartiers.get(IMAGES_ECLATS[e.genre]);
  const img = images ? imageQuartier(r, IMAGES_ECLATS[e.genre], Math.min(2, Math.floor(t * 3))) : null;
  if (!img) return dessin(ctx, cam, e, t);
  const c = versEcran(cam, e.pos, 0.6);
  const l = e.rayon * 2 * cam.echelle * 1.6;
  ctx.drawImage(img, c.x - l / 2, c.y - l / 2, l, l);
}

/** Barre de vie au-dessus de quelque chose (couleur de l'équipe), avec un niveau éventuel. */
export function barreDeVie(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  pos: Vec,
  z: number,
  part: number,
  couleur: string,
  largeur = 1.6,
): void {
  const c = versEcran(cam, pos, z);
  const l = largeur * cam.echelle;
  const h = Math.max(4, cam.echelle * 0.18);
  ctx.fillStyle = 'rgba(15,15,25,0.8)';
  ctx.fillRect(c.x - l / 2 - 1, c.y - 1, l + 2, h + 2);
  ctx.fillStyle = couleur;
  ctx.fillRect(c.x - l / 2, c.y, l * Math.max(0, Math.min(1, part)), h);
}

function icone(ctx: CanvasRenderingContext2D, cle: string, c: Vec, taille: number, couleur: string): void {
  ctx.save();
  ctx.translate(c.x - taille / 2, c.y - taille / 2);
  ctx.scale(taille / 24, taille / 24);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(20,20,30,0.8)';
  ctx.stroke(trace(cle));
  ctx.fillStyle = couleur;
  ctx.fill(trace(cle), 'evenodd');
  ctx.restore();
}

export function dessineCoffre(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  c: Coffre,
  r: Ressources,
  temps: number,
): void {
  const img = imageQuartier(r, 'coffre', 0);
  const p = versEcran(cam, c.pos, 0.6 + Math.sin(temps * 3) * 0.15);
  const l = cam.echelle * 2.2;
  if (img) ctx.drawImage(img, p.x - l / 2, p.y - l * 0.6, l, l);
  else icone(ctx, 'coffre', p, l * 0.8, '#ffcf5a');
}

export function dessineAntenne(ctx: CanvasRenderingContext2D, cam: Camera, a: Antenne, r: Ressources): void {
  const img = imageQuartier(r, 'antenne', a.proprio === null ? 0 : 1);
  const p = versEcran(cam, a.pos);
  const l = cam.echelle * 5;
  if (img) ctx.drawImage(img, p.x - l / 2, p.y - l * 0.92, l, l);
  else
    icone(
      ctx,
      'antenne',
      { x: p.x, y: p.y - cam.echelle * 1.6 },
      cam.echelle * 3,
      a.proprio === null ? '#d0d4dc' : COULEURS[a.proprio],
    );
  if (a.capture > 0 && a.preneur !== null)
    barreDeVie(ctx, cam, a.pos, 3.6, a.capture, COULEURS[a.preneur], 2.4);
}

export function dessineCamp(ctx: CanvasRenderingContext2D, cam: Camera, c: CampNeutre, r: Ressources): void {
  const img = imageQuartier(r, 'camp', c.retour > 0 ? 1 : 0);
  const p = versEcran(cam, decale(cam, c.pos, -2.5, -2.5));
  const l = cam.echelle * 6;
  if (img) ctx.drawImage(img, p.x - l / 2, p.y - l * 0.92, l, l);
  else
    icone(
      ctx,
      'camp',
      { x: p.x, y: p.y - cam.echelle },
      cam.echelle * 2.4,
      c.retour > 0 ? '#9aa0a8' : '#e9a23b',
    );
}
