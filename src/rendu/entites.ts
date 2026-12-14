/* Dessin des bâtiments, fêtards, héros, projectiles et éclats, en vue trois quarts :
   chaque élément est posé sur ses pieds, et ceux du bas de l'écran passent devant. */
import { BATIMENTS } from '../donnees/batiments';
import { COULEURS } from '../donnees/equipes';
import { prete, videDuBas } from '../moteur/sprites';
import type { Batiment, Eclat, Fetard, Heros, Projectile, Vec } from '../simulation/types';
import { METRES_PAR_UNITE, versEcran, type Camera } from './camera';
import { DECOR_DES_BATIMENTS, LARGEUR_BATIMENT, type Ressources } from './ressources';

const HAUTEUR_HEROS = 2.6;

export function barreDeVie(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  l: number,
  part: number,
  couleur: string,
): void {
  const h = Math.max(3, l * 0.09);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - l / 2 - 1, y - 1, l + 2, h + 2);
  ctx.fillStyle = couleur;
  ctx.fillRect(x - l / 2, y, l * Math.max(0, part), h);
}

function anneau(ctx: CanvasRenderingContext2D, p: Vec, rayon: number, couleur: string): void {
  ctx.fillStyle = couleur;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rayon, rayon * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function batimentSimple(ctx: CanvasRenderingContext2D, b: Batiment, p: Vec, e: number): number {
  const def = BATIMENTS[b.type];
  const l = 4 * e;
  const h = 3.2 * e;
  ctx.fillStyle = def.couleur;
  ctx.fillRect(p.x - l / 2, p.y - h, l, h);
  ctx.fillStyle = COULEURS[b.siege];
  ctx.fillRect(p.x - l / 2 - 0.2 * e, p.y - h - 0.8 * e, l + 0.4 * e, 0.9 * e);
  ctx.font = `${Math.round(1.8 * e)}px system-ui`;
  ctx.textAlign = 'center';
  ctx.fillText(def.icone, p.x, p.y - h * 0.3);
  return h + 0.8 * e;
}

export function dessineBatiment(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  r: Ressources,
  b: Batiment,
): void {
  const p = versEcran(cam, { x: b.pos.x, y: b.pos.y + 1.5 });
  const e = cam.echelle;
  anneau(ctx, p, 3 * e, COULEURS[b.siege]);
  const idDecor = DECOR_DES_BATIMENTS[b.type];
  const decor = idDecor ? r.decors.get(idDecor) : undefined;
  const img = decor?.images[0];
  let hauteur: number;
  if (decor && prete(img)) {
    const l = LARGEUR_BATIMENT[b.type] * (1 + 0.15 * (b.niveau - 1)) * e;
    const totale = (l * img.naturalHeight) / img.naturalWidth;
    const vide = videDuBas(img) * totale;
    hauteur = totale - vide;
    ctx.drawImage(img, p.x - l / 2, p.y - totale + vide, l, totale);
    ctx.fillStyle = COULEURS[b.siege];
    ctx.fillRect(p.x - l / 2, p.y - hauteur - 0.6 * e, 0.25 * e, 1.2 * e);
    ctx.fillRect(p.x - l / 2 + 0.25 * e, p.y - hauteur - 0.6 * e, 0.9 * e, 0.5 * e);
  } else hauteur = batimentSimple(ctx, b, p, e);
  ctx.fillStyle = '#ffe14d';
  ctx.font = `${Math.round(0.9 * e)}px system-ui`;
  ctx.textAlign = 'center';
  ctx.fillText('★'.repeat(b.niveau), p.x, p.y - hauteur - 1.2 * e);
  if (b.pv < b.pvMax)
    barreDeVie(ctx, p.x, p.y - hauteur - 1.1 * e, 3.5 * e, b.pv / b.pvMax, COULEURS[b.siege]);
}

export function dessineFetard(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  r: Ressources,
  f: Fetard,
  temps: number,
): void {
  const p = versEcran(cam, f.pos);
  const e = cam.echelle;
  anneau(ctx, p, 0.8 * e, COULEURS[f.siege]);
  const planche = r.fetards[f.id % Math.max(1, r.fetards.length)];
  const hauteur = r.hauteurFetard * METRES_PAR_UNITE * e;
  if (!planche || !prete(planche.image)) {
    ctx.fillStyle = COULEURS[f.siege];
    ctx.fillRect(p.x - 0.4 * e, p.y - hauteur, 0.8 * e, hauteur);
  } else {
    const nom = f.frappe > 0 ? 'attaque' : 'marche';
    const anim = planche.animations.find((a) => a.name === nom) ?? planche.animations[0];
    const image = anim ? Math.floor((temps + f.id * 0.37) * anim.fps) % anim.frames : 0;
    const l = (hauteur * planche.largeur) / planche.hauteur;
    ctx.drawImage(
      planche.image,
      image * planche.largeur,
      (anim?.row ?? 0) * planche.hauteur,
      planche.largeur,
      planche.hauteur,
      p.x - l / 2,
      p.y - hauteur,
      l,
      hauteur,
    );
  }
  if (f.pv < f.pvMax)
    barreDeVie(ctx, p.x, p.y - hauteur - 0.4 * e, 1.4 * e, f.pv / f.pvMax, COULEURS[f.siege]);
}

function poseDuHeros(h: Heros, temps: number): string {
  if (h.effets.etourdi > 0) return 'hit';
  if (h.pose) return h.pose;
  if (h.direction.x === 0 && h.direction.y === 0) return 'idle';
  return Math.floor(temps * 6) % 2 === 0 ? 'walk1' : 'walk2';
}

export function dessineHeros(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  r: Ressources,
  h: Heros,
  temps: number,
): void {
  const p = versEcran(cam, h.pos);
  const e = cam.echelle;
  anneau(ctx, p, 1.1 * e, COULEURS[h.siege]);
  const perso = r.personnages.get(h.perso);
  const repos = perso?.poses.get('idle');
  const pose = poseDuHeros(h, temps);
  const img = perso?.poses.get(pose) ?? repos;
  const hauteur = HAUTEUR_HEROS * e;
  if (perso && prete(img) && prete(repos)) {
    const s = (perso.fiche.adjust?.[pose]?.s ?? 1) * (hauteur / repos.naturalHeight);
    const l = img.naturalWidth * s;
    const demi = (repos.naturalWidth * s) / 2;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (h.gauche) ctx.scale(-1, 1);
    ctx.drawImage(img, -demi, -img.naturalHeight * s, l, img.naturalHeight * s);
    ctx.restore();
  } else {
    ctx.fillStyle = COULEURS[h.siege];
    ctx.fillRect(p.x - 0.5 * e, p.y - hauteur, e, hauteur);
  }
  barreDeVie(ctx, p.x, p.y - hauteur - 0.5 * e, 2 * e, h.pv / h.pvMax, COULEURS[h.siege]);
}

export function dessineProjectile(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  r: Ressources,
  pr: Projectile,
): void {
  const p = versEcran(cam, { x: pr.pos.x, y: pr.pos.y - 1 });
  const e = cam.echelle;
  const img = pr.image ? trouvePose(r, pr.image) : undefined;
  if (prete(img)) {
    const l = 2.4 * e;
    const h = (l * img.naturalHeight) / img.naturalWidth;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(pr.vitesse.y, pr.vitesse.x));
    ctx.drawImage(img, -l / 2, -h / 2, l, h);
    ctx.restore();
    return;
  }
  ctx.fillStyle = pr.couleur;
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.arc(p.x, p.y, Math.max(3, pr.rayon * 0.5 * e), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

/** Une image de projectile (pj_…) existe chez un seul personnage : on la cherche chez tous. */
export function trouvePose(r: Ressources, pose: string): HTMLImageElement | undefined {
  for (const p of r.personnages.values()) {
    const img = p.poses.get(pose);
    if (img) return img;
  }
  return undefined;
}

export function dessineEclat(ctx: CanvasRenderingContext2D, cam: Camera, ec: Eclat): void {
  const p = versEcran(cam, ec.pos);
  const avance = 1 - ec.duree / ec.dureeMax;
  ctx.strokeStyle = ec.couleur;
  ctx.globalAlpha = 1 - avance;
  ctx.lineWidth = Math.max(2, 0.3 * cam.echelle);
  ctx.beginPath();
  ctx.ellipse(
    p.x,
    p.y,
    ec.rayon * cam.echelle * (0.4 + avance * 0.6),
    ec.rayon * cam.echelle * 0.5 * (0.4 + avance * 0.6),
    0,
    0,
    Math.PI * 2,
  );
  ctx.stroke();
  ctx.globalAlpha = 1;
}
