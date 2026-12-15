/* Héros, recrues et créatures neutres. Un héros joue ses planches isométriques quand la banque les a
   (sinon son sprite de profil) ; une recrue prend l'image de son quartier, sinon une version réduite
   du héros de son équipe. */
import { COULEURS } from '../donnees/equipes';
import { DUREE_FRAPPE } from '../donnees/reglages';
import { prete, type AnimationPlanche } from '../moteur/sprites';
import { MASCOTTES_SORTES } from '../simulation/mascottes';
import type { Etat, Heros, Unite, Vec } from '../simulation/types';
import { tourneVec, versEcran, type Camera } from './iso';
import { imageQuartier, quartierDe, type Ressources } from './ressources';
import { aUnePlanche, elanDeFrappe, imageAnimee } from './sbires';
import { DEFAUT, estParDefaut, premierDessine, teinte } from './equipe';

/** Image d'une recrue : celle du quartier du héros, sinon celle par défaut ; un tireur garde un tireur
    (le tireur par défaut passe avant la recrue de mêlée du héros, pour qu'on le voie lancer de loin). */
function idRecrue(r: Ressources, perso: string, tireur: boolean): string {
  const q = quartierDe(perso);
  const noms = tireur ? ['recrue-tireur', 'recrue'] : ['recrue'];
  const ids = noms.flatMap((n) => [...(q ? [`${q}-${n}`] : []), `${DEFAUT}-${n}`]);
  return premierDessine(r, ids) ?? `${q ?? ''}-recrue`;
}

/** Taille d'un héros debout, en mètres. */
const TAILLE_HEROS = 3.2;
const TAILLE_RECRUE = 2.2;
const TAILLE_NEUTRE = 2.2;

export function anneau(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  pos: Vec,
  rayon: number,
  couleur: string,
  plein = false,
): void {
  const p = versEcran(cam, pos);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rayon * cam.echelle, rayon * cam.echelle * 0.5, 0, 0, Math.PI * 2);
  if (plein) {
    // socle des héros : disque translucide et liseré sombre, l'équipe se lit de loin
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = couleur;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(15,15,25,0.7)';
    ctx.lineWidth = Math.max(4, cam.echelle * 0.26);
    ctx.stroke();
  }
  ctx.strokeStyle = couleur;
  ctx.lineWidth = Math.max(2, cam.echelle * (plein ? 0.18 : 0.12));
  ctx.stroke();
}

function ombre(ctx: CanvasRenderingContext2D, cam: Camera, pos: Vec, rayon: number): void {
  const p = versEcran(cam, pos);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rayon * cam.echelle, rayon * cam.echelle * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Dessine une image posée sur ses pieds, retournée si `miroir`. */
function pose(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  pied: Vec,
  l: number,
  h: number,
  piedY: number,
  miroir: boolean,
  elan = 0,
): void {
  ctx.save();
  ctx.translate(pied.x, pied.y);
  if (miroir) ctx.scale(-1, 1);
  // coup porté : le corps se jette en avant et se penche, puis revient
  if (elan > 0) {
    ctx.translate(elan * l * 0.22, 0);
    ctx.rotate(elan * 0.22);
  }
  ctx.drawImage(img, sx, sy, sw, sh, -l / 2, -piedY, l, h);
  ctx.restore();
}

/** Diagonale à l'écran d'une direction du sol : vers le bas (se) ou le haut (ne), et miroir à gauche. */
function orientation(cam: Camera, sol: Vec): { haut: boolean; miroir: boolean } {
  const regard = tourneVec(sol, cam.tour);
  return { haut: regard.x + regard.y < -0.05, miroir: regard.x - regard.y < 0 };
}

function animationDe(
  anims: Map<string, AnimationPlanche>,
  h: Heros,
  haut: boolean,
): AnimationPlanche | undefined {
  const sens = haut ? 'ne' : 'se';
  const bouge = h.direction.x !== 0 || h.direction.y !== 0;
  const demandes = [
    h.pose && h.pose !== 'attaque' ? `${h.pose}_se` : '',
    h.pose ? `attaque_${sens}` : '',
    h.pose ? 'attaque_se' : '',
    bouge ? `marche_${sens}` : `repos_${sens}`,
    bouge ? 'marche_se' : 'repos_se',
  ];
  for (const nom of demandes) {
    const a = nom ? anims.get(nom) : undefined;
    if (a && prete(a.image)) return a;
  }
  return undefined;
}

function herosAnime(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  h: Heros,
  r: Ressources,
  temps: number,
): boolean {
  const anims = r.animations.get(h.perso);
  if (!anims) return false;
  const o = orientation(cam, h.regard);
  const a = animationDe(anims, h, o.haut);
  if (!a) return false;
  const k = (TAILLE_HEROS * cam.echelle) / a.hauteurDebout;
  const image = Math.floor(temps * a.fps) % a.images;
  const pied = versEcran(cam, h.pos);
  pose(
    ctx,
    a.image,
    image * a.largeur,
    a.ligne * a.hauteur,
    a.largeur,
    a.hauteur,
    pied,
    a.largeur * k,
    a.hauteur * k,
    a.sol * k,
    o.miroir,
  );
  return true;
}

/** Sprite de profil d'un personnage (repli tant qu'il n'a pas de planche isométrique). */
function profil(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  perso: string,
  pos: Vec,
  taille: number,
  miroir: boolean,
  r: Ressources,
  bond: number,
  elan = 0,
): void {
  const p = r.personnages.get(perso);
  const img = p?.poses.get('idle') ?? p?.poses.get('portrait');
  const pied = versEcran(cam, pos);
  if (!prete(img)) {
    ctx.fillStyle = '#e8d2b0';
    ctx.fillRect(
      pied.x - cam.echelle * 0.3,
      pied.y - taille * cam.echelle,
      cam.echelle * 0.6,
      taille * cam.echelle,
    );
    return;
  }
  const h = taille * cam.echelle;
  const l = (h * img.naturalWidth) / img.naturalHeight;
  pose(
    ctx,
    img,
    0,
    0,
    img.naturalWidth,
    img.naturalHeight,
    { x: pied.x, y: pied.y - bond },
    l,
    h,
    h,
    miroir,
    elan,
  );
}

export function dessineHeros(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  h: Heros,
  r: Ressources,
  temps: number,
): void {
  if (h.reapparition > 0) return;
  ombre(ctx, cam, h.pos, 0.7);
  anneau(ctx, cam, h.pos, 1, COULEURS[h.siege], true);
  if (herosAnime(ctx, cam, h, r, temps)) return;
  const bouge = h.direction.x !== 0 || h.direction.y !== 0;
  const bond = bouge ? Math.abs(Math.sin(temps * 12)) * cam.echelle * 0.15 : 0;
  // sans planche isométrique : enchaînement de coups pendant l'attaque ou la capacité
  const elan = h.pose ? Math.max(0, Math.sin(temps * 16)) : 0;
  profil(ctx, cam, h.perso, h.pos, TAILLE_HEROS, orientation(cam, h.regard).miroir, r, bond, elan);
}

/** Hauteur d'une image fixe (recadrée) par rapport à la taille de l'unité, comme dans les planches. */
const HAUTEUR_FIXE = 1.05;

const GRANDEURS: Partial<Record<Unite['genre'], number>> = { super: 1.3, boss: 3, mascotte: 2.6, chef: 1.8 };

/** L'image d'une créature neutre : le chef reprend celle du boss, la mascotte a sa planche par sorte. */
function idNeutre(etat: Etat, u: Unite): string {
  if (u.genre === 'chef') return 'boss';
  if (u.genre === 'mascotte') return `mascotte-${MASCOTTES_SORTES[etat.mascotte.sorte]?.id ?? 'flamant'}`;
  return u.genre;
}

/** L'image fixe de la mascotte du moment (seulement la sienne, pas celle d'une autre sorte). */
function imageMascotte(etat: Etat, r: Ressources): HTMLImageElement | null {
  const img = imageQuartier(r, 'mascotte', etat.mascotte.sorte);
  return img && (r.quartiers.get('mascotte') ?? [])[etat.mascotte.sorte] === img ? img : null;
}

function neutre(ctx: CanvasRenderingContext2D, cam: Camera, u: Unite, elan: number): void {
  const sol = versEcran(cam, u.pos);
  const p = { x: sol.x + (u.gauche ? -1 : 1) * elan * cam.echelle * 0.5, y: sol.y };
  const gros = u.genre === 'boss' || u.genre === 'chef' || u.genre === 'mascotte';
  const e = cam.echelle * (u.genre === 'boss' ? 2.2 : u.genre === 'mascotte' ? 1.9 : gros ? 1.4 : 0.8);
  ctx.fillStyle = u.genre === 'mascotte' ? '#ff8fc0' : gros ? '#7d8fa8' : '#8c8478';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - e * 0.8, e * 0.7, e * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = gros ? '#ffd23d' : '#2b2b30';
  ctx.fillRect(p.x - e * 0.45, p.y - e * 1.25, e * 0.9, e * 0.22);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(p.x - e * 0.3, p.y - e * 1.22, e * 0.14, e * 0.14);
  ctx.fillRect(p.x + e * 0.16, p.y - e * 1.22, e * 0.14, e * 0.14);
}

/** Dernière position et sens vu de chaque unité, pour la tourner vers où elle va (selon la vue). */
const suivis = new Map<number, { pos: Vec; gauche: boolean }>();

function versLaGauche(cam: Camera, u: Unite): boolean {
  const avant = suivis.get(u.id);
  let gauche = avant?.gauche ?? u.gauche;
  if (avant) {
    const d = tourneVec({ x: u.pos.x - avant.pos.x, y: u.pos.y - avant.pos.y }, cam.tour);
    if (Math.abs(d.x - d.y) > 0.01) gauche = d.x - d.y < 0;
  }
  if (suivis.size > 2000) suivis.clear();
  suivis.set(u.id, { pos: { ...u.pos }, gauche });
  return gauche;
}

/** Image d'une unité et couleur d'équipe à peindre (recrues par défaut seulement). */
function apparence(etat: Etat, u: Unite, r: Ressources): { id: string; couleur: string | null } {
  // le chef d'une zone de boss reprend le dessin du boss, en plus petit
  if (u.camp === -1) return { id: idNeutre(etat, u), couleur: null };
  const perso = etat.joueurs.find((j) => j.siege === u.camp)?.heros ?? '';
  const id = idRecrue(r, perso, u.genre === 'distance');
  return { id, couleur: estParDefaut(id) ? COULEURS[u.camp] : null };
}

/** Image d'une planche d'animation : case non recadrée, le personnage en occupe 70 % de la hauteur, pieds à 90 %. */
function poseAnimee(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  couleur: string | null,
  pied: Vec,
  taille: number,
  gauche: boolean,
): void {
  const h = taille / 0.7;
  const l = (h * image.naturalWidth) / image.naturalHeight;
  const vue = couleur ? teinte(image, couleur) : image;
  pose(ctx, vue, 0, 0, image.naturalWidth, image.naturalHeight, pied, l, h, h * 0.9, gauche);
}

export function dessineUnite(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  etat: Etat,
  u: Unite,
  r: Ressources,
  temps: number,
): void {
  const grand = GRANDEURS[u.genre] ?? 1;
  const gauche = versLaGauche(cam, u);
  ombre(ctx, cam, u.pos, 0.45 * grand);
  if (u.camp !== -1) anneau(ctx, cam, u.pos, 0.5 * grand, COULEURS[u.camp]);
  const { id, couleur } = apparence(etat, u, r);
  const pied = versEcran(cam, u.pos);
  const taille = (u.camp === -1 ? TAILLE_NEUTRE : TAILLE_RECRUE) * grand * cam.echelle;
  const elan = elanDeFrappe(u.frappe);
  const image = imageAnimee(
    r,
    id,
    u.frappe > 0 ? 'Attaque' : 'Marche',
    u.frappe > 0 ? 1 - u.frappe / DUREE_FRAPPE : temps + u.id * 0.37,
  );
  if (image) return poseAnimee(ctx, image, couleur, pied, taille, gauche);
  // planche en cours de chargement : rien plutôt qu'une autre forme qui ferait clignoter l'unité
  if (aUnePlanche(r, id)) return;
  const variante = u.frappe > 0 ? 2 : u.camp === -1 ? 0 : 1;
  const img =
    u.genre === 'mascotte'
      ? imageMascotte(etat, r)
      : imageQuartier(r, id, u.camp === -1 ? (u.frappe > 0 ? 1 : 0) : variante);
  if (img) {
    // image fixe recadrée : le personnage à la même hauteur que dans les planches animées
    const h = taille * HAUTEUR_FIXE;
    const l = (h * img.naturalWidth) / img.naturalHeight;
    const vue = couleur ? teinte(img, couleur) : img;
    pose(ctx, vue, 0, 0, img.naturalWidth, img.naturalHeight, pied, l, h, h, gauche, elan);
    return;
  }
  if (u.camp === -1) return neutre(ctx, cam, u, elan);
  const perso = etat.joueurs.find((j) => j.siege === u.camp)?.heros ?? '';
  const bond = Math.abs(Math.sin(temps * 10 + u.id)) * cam.echelle * 0.1;
  profil(ctx, cam, perso, u.pos, TAILLE_RECRUE * grand, gauche, r, bond, elan);
}
