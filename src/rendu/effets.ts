/* Effets et repères : projectiles, éclats (impact, explosion, soin, montée de niveau, onde), barres de
   vie, colis, antennes et camps. Images de la banque quand elles existent (quartiers/effet-*). */
import { COULEURS } from '../donnees/equipes';
import { NEUTRES } from '../donnees/reglages';
import type { Antenne, CampNeutre, Coffre, Eclat, Projectile, Vec } from '../simulation/types';
import { trace } from '../ui/icones';
import { cabaneCamp } from '../simulation/carte';
import { eclatPlanche, projectilePlanche } from './attaques';
import { versEcran, type Camera } from './iso';
import { imageQuartier, type Ressources } from './ressources';

const IMAGES_ECLATS: Record<Eclat['genre'], string> = {
  impact: 'effet-impact',
  explosion: 'effet-explosion',
  soin: 'effet-soin',
  niveau: 'effet-niveau',
  onde: 'effet-onde',
  poussiere: 'effet-poussiere',
  chantier: 'effet-chantier',
  effondrement: 'effet-effondrement',
  ko: 'effet-ko',
  thunes: 'effet-thunes',
  apparition: 'effet-apparition',
  mascotte: 'effet-mascotte',
  plante: 'effet-plante',
};

/** Dessin de secours (sans image dans la banque) pour les effets apparus après les premiers. */
const SECOURS: Record<Eclat['genre'], Eclat['genre']> = {
  impact: 'impact',
  explosion: 'explosion',
  soin: 'soin',
  niveau: 'niveau',
  onde: 'onde',
  poussiere: 'onde',
  chantier: 'niveau',
  effondrement: 'explosion',
  ko: 'impact',
  thunes: 'niveau',
  apparition: 'soin',
  mascotte: 'niveau',
  plante: 'explosion',
};

/** Opacité de chaque effet (image de la banque) : la lumière, les ondes et la poussière sont translucides
    pour qu'on voie le terrain et les personnages au travers ; les objets (pièces, éclaboussures) restent pleins. */
const OPACITES: Record<Eclat['genre'], number> = {
  impact: 0.9,
  explosion: 0.9,
  soin: 0.7,
  niveau: 0.75,
  onde: 0.6,
  poussiere: 0.55,
  chantier: 0.7,
  effondrement: 0.8,
  ko: 1,
  thunes: 1,
  apparition: 0.65,
  mascotte: 0.7,
  plante: 0.85,
};

/** Effets de lumière : ajoutés à ce qu'il y a dessous (ils éclairent au lieu de recouvrir). */
const LUMINEUX: readonly Eclat['genre'][] = ['soin', 'niveau', 'apparition', 'mascotte'];

/** Effets posés au sol (leur image monte depuis leur pied) ; les autres sont centrés. */
const AU_SOL: readonly Eclat['genre'][] = [
  'poussiere',
  'chantier',
  'effondrement',
  'apparition',
  'thunes',
  'mascotte',
];

export function dessineProjectile(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  p: Projectile,
  res: Ressources,
): void {
  if (projectilePlanche(ctx, cam, p, res)) return;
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
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * 0.7, 0, Math.PI * 2);
  ctx.fill();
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
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      ctx.fillStyle = i % 3 === 0 ? e.couleur : i % 3 === 1 ? '#ffffff' : '#ffd23d';
      const d = r * t;
      ctx.fillRect(c.x + Math.cos(a) * d, c.y - r * 0.3 + Math.sin(a) * d * 0.6 - t * r * 0.4, 5, 5);
    }
    ctx.fillStyle = 'rgba(80,80,90,0.6)';
    ellipse(ctx, { x: c.x, y: c.y - r * 0.3 }, r * 0.5 * (1 - t * 0.5), r * 0.4);
    ctx.fill();
  } else if (e.genre === 'soin' || e.genre === 'niveau') {
    ctx.fillStyle = e.genre === 'soin' ? '#7dffa0' : '#ffd23d';
    for (let i = 0; i < 5; i++) {
      const x = c.x + Math.sin(i * 2.4) * r * 0.6;
      const y = c.y - t * cam.echelle * 2.5 - (i % 2) * cam.echelle * 0.6;
      ctx.fillRect(x - 4, y - 1.5, 8, 3);
      ctx.fillRect(x - 1.5, y - 4, 3, 8);
    }
  } else {
    ctx.fillStyle = e.couleur;
    ctx.save();
    ctx.translate(c.x, c.y - cam.echelle);
    const s = (r / 12) * (0.6 + t);
    ctx.scale(s, s);
    ctx.translate(-12, -12);
    ctx.fill(trace('impact'));
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/** Image de l'effet à cet instant : début, pic, fin ; « sonné » tourne en boucle. */
function imageEclat(r: Ressources, e: Eclat, t: number): HTMLImageElement | null {
  const n = e.genre === 'ko' ? Math.floor(t * 9) % 3 : Math.min(2, Math.floor(t * 3));
  return r.quartiers.get(IMAGES_ECLATS[e.genre]) ? imageQuartier(r, IMAGES_ECLATS[e.genre], n) : null;
}

export function dessineEclat(ctx: CanvasRenderingContext2D, cam: Camera, e: Eclat, r: Ressources): void {
  if (eclatPlanche(ctx, cam, e, r)) return;
  const t = 1 - e.duree / e.dureeMax;
  const img = imageEclat(r, e, t);
  if (!img) return dessin(ctx, cam, { ...e, genre: SECOURS[e.genre] }, t);
  if (e.genre === 'niveau') return aura(ctx, cam, e, img, t);
  ctx.save();
  ctx.globalAlpha = OPACITES[e.genre];
  if (LUMINEUX.includes(e.genre)) ctx.globalCompositeOperation = 'lighter';
  imageEclatPlacee(ctx, cam, e, img);
  ctx.restore();
}

function imageEclatPlacee(ctx: CanvasRenderingContext2D, cam: Camera, e: Eclat, img: HTMLImageElement): void {
  const l = e.rayon * 2 * cam.echelle * 1.6;
  const h = (l * img.naturalHeight) / img.naturalWidth;
  if (AU_SOL.includes(e.genre)) {
    const pied = versEcran(cam, e.pos);
    ctx.drawImage(img, pied.x - l / 2, pied.y - h * 0.85, l, h);
    return;
  }
  // « sonné » tourne au-dessus de la tête
  const c = versEcran(cam, e.pos, e.genre === 'ko' ? 2.3 : 0.6);
  ctx.drawImage(img, c.x - l / 2, c.y - h / 2, l, h);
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
  etiquetteAntenne(ctx, cam, a);
}

/** Ce que rapporte l'antenne, écrit à son pied (couleur de son propriétaire). */
function etiquetteAntenne(ctx: CanvasRenderingContext2D, cam: Camera, a: Antenne): void {
  const p = versEcran(cam, a.pos, -0.9);
  const taille = Math.max(12, cam.echelle * 0.5);
  const texte = `+${String(NEUTRES.revenuAntenne).replace('.', ',')}/s`;
  ctx.save();
  ctx.font = `800 ${Math.round(taille)}px system-ui, sans-serif`;
  const l = ctx.measureText(texte).width + taille * 1.6;
  ctx.fillStyle = 'rgba(15,15,25,0.75)';
  ctx.beginPath();
  ctx.roundRect(p.x - l / 2, p.y - taille * 0.75, l, taille * 1.5, taille * 0.75);
  ctx.fill();
  icone(ctx, 'argent', { x: p.x - l / 2 + taille * 0.85, y: p.y }, taille * 1.05, '#ffd23d');
  ctx.fillStyle = a.proprio === null ? '#ffffff' : COULEURS[a.proprio];
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(texte, p.x - l / 2 + taille * 1.5, p.y + 1);
  ctx.restore();
}

export function dessineCamp(ctx: CanvasRenderingContext2D, cam: Camera, c: CampNeutre, r: Ressources): void {
  const img = imageQuartier(r, 'camp', c.retour > 0 ? 1 : 0);
  const p = versEcran(cam, cabaneCamp(c.pos));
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

/** Hauteur de l'aura de montée de niveau, en mètres : elle enveloppe tout le héros. */
const HAUTEUR_AURA = 5.5;

/** Montée de niveau : colonne de lumière posée aux pieds du héros, translucide (le héros reste
    visible au travers), qui s'ouvre puis s'efface. */
function aura(ctx: CanvasRenderingContext2D, cam: Camera, e: Eclat, img: HTMLImageElement, t: number): void {
  const h = HAUTEUR_AURA * cam.echelle * (e.rayon / 2.4);
  const l = (h * img.naturalWidth) / img.naturalHeight;
  const pied = versEcran(cam, e.pos);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = OPACITES.niveau * Math.min(1, (1 - t) * 3);
  ctx.drawImage(img, pied.x - l / 2, pied.y - h * 0.9, l, h);
  ctx.restore();
}
