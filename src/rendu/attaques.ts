/* Effets des attaques des héros tirés de leur planche `<perso>-attaques` dans la banque : une ligne par
   attaque (base, capacité 1, capacité 2, ultime) de 4 images (départ, en vol, impact, dissipation). Les
   projectiles y sont dessinés vers la droite : on les tourne vers leur direction à l'écran. */
import { herosParId, lisImageAttaque } from '../donnees/heros';
import type { Eclat, Projectile } from '../simulation/types';
import { versEcran, type Camera } from './iso';
import { imageQuartier, type Ressources } from './ressources';

const IMAGES_PAR_LIGNE = 4;
/** Image « en vol » d'une ligne. */
const EN_VOL = 1;
/** Hauteur (m) des projectiles et des effets au-dessus du sol. */
const HAUTEUR = 1.2;
/** Taille d'un projectile à l'écran, en mètres (au moins). */
const TAILLE_PROJECTILE = 1.8;
/** Les effets de la planche sont plus larges que leur rayon de jeu (les images ont des marges). */
const MARGE_IMAGE = 1.6;

/** Planche et ligne par défaut (defaut-attaques, defaut-attaques-2) selon le genre de l'attaque. */
function parDefaut(heros: string, ligne: number): [string, number] {
  const kit = herosParId(heros);
  if (ligne === 0) return ['defaut-attaques', kit.famille === 'melee' ? 0 : 1];
  const c = ligne === 3 ? kit.ultime : kit.capacites[ligne === 1 ? 0 : 1];
  if (ligne === 3) return ['defaut-attaques-2', c.genre === 'projectile' ? 3 : 2];
  const lignes: Record<typeof c.genre, [string, number]> = {
    zone: ['defaut-attaques', 2],
    ruee: ['defaut-attaques', 3],
    projectile: ['defaut-attaques-2', 0],
    soin: ['defaut-attaques-2', 1],
  };
  return lignes[c.genre];
}

/** Image n de la ligne d'attaque d'un héros : sa planche, sinon la planche par défaut. */
function image(r: Ressources, heros: string, ligne: number, n: number): HTMLImageElement | null {
  const [id, l] = r.quartiers.get(`${heros}-attaques`)
    ? [`${heros}-attaques`, ligne]
    : parDefaut(heros, ligne);
  return r.quartiers.get(id) ? imageQuartier(r, id, l * IMAGES_PAR_LIGNE + n) : null;
}

/** Dessine un projectile avec l'image de sa planche ; renvoie false s'il n'en a pas (dessin de secours). */
export function projectilePlanche(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  p: Projectile,
  r: Ressources,
): boolean {
  const planche = lisImageAttaque(p.image);
  const img = planche ? image(r, planche.heros, planche.ligne, EN_VOL) : null;
  if (!img) return false;
  const c = versEcran(cam, p.pos, HAUTEUR);
  const devant = versEcran(cam, { x: p.pos.x + p.vitesse.x, y: p.pos.y + p.vitesse.y }, HAUTEUR);
  const l = Math.max(TAILLE_PROJECTILE, p.rayon * 2) * cam.echelle;
  const h = (l * img.naturalHeight) / img.naturalWidth;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(Math.atan2(devant.y - c.y, devant.x - c.x));
  ctx.drawImage(img, -l / 2, -h / 2, l, h);
  ctx.restore();
  return true;
}

/** Dessine un éclat tiré d'une planche d'attaques ; renvoie false sans image (dessin de secours). */
export function eclatPlanche(ctx: CanvasRenderingContext2D, cam: Camera, e: Eclat, r: Ressources): boolean {
  if (!e.attaque) return false;
  const t = 1 - e.duree / e.dureeMax;
  const { heros, ligne, de } = e.attaque;
  const n = Math.min(IMAGES_PAR_LIGNE - 1, de + Math.floor(t * (IMAGES_PAR_LIGNE - de)));
  const img = image(r, heros, ligne, n);
  if (!img) return false;
  const l = e.rayon * 2 * cam.echelle * MARGE_IMAGE;
  const h = (l * img.naturalHeight) / img.naturalWidth;
  const c = versEcran(cam, e.pos, ligne === 0 ? HAUTEUR : 0.4);
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.drawImage(img, c.x - l / 2, c.y - h / 2, l, h);
  ctx.restore();
  return true;
}
