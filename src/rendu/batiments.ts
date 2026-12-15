/* Bâtiments du quartier et tours d'avenue : l'image du quartier du héros quand la banque l'a, sinon
   un volume isométrique aux couleurs du quartier, avec l'icône de sa fonction sur le toit. */
import { BATIMENTS } from '../donnees/batiments';
import { COULEURS } from '../donnees/equipes';
import { TOURS } from '../donnees/reglages';
import type { Batiment, Etat } from '../simulation/types';
import { trace } from '../ui/icones';
import { DEFAUT, elementDe, estParDefaut, premierDessine, teinte } from './equipe';
import { decale, versEcran, type Camera } from './iso';
import { imageQuartier, quartierDe, type Ressources } from './ressources';

interface Palette {
  toit: string;
  mur: string;
}

/** Couleurs de chaque quartier, en attendant ses images (bar du Lez, festival de glisse, Tarasque…). */
const PALETTES: Record<string, Palette> = {
  lolo: { toit: '#e07b39', mur: '#f1e3c6' },
  mat: { toit: '#ff4fa3', mur: '#a7adb5' },
  bubu: { toit: '#3d9bff', mur: '#cfd8e3' },
  roulie: { toit: '#f4f7fb', mur: '#8b5a3c' },
  'mar-1': { toit: '#bfe8ff', mur: '#2d4f8f' },
};
const PALETTE_NEUTRE: Palette = { toit: '#8e7cc3', mur: '#e8dcc8' };

const COTE = { grand: 6.4, moyen: 4.4, petit: 3 };
const COTE_TOUR = 3.2;
const COTE_TOUR_INTERIEURE = 4;
/** Variantes des tours dans la banque : intacte, endommagée, détruite. */
const TOUR_ABIMEE = 1;
const TOUR_DETRUITE = 2;
const SEUIL_ABIMEE = 0.5;

function assombrit(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number): number => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

function hauteurDe(b: Batiment): number {
  if (b.type === 'tour') return interieure(b) ? 5.6 : 4.4;
  if (b.type === 'qg') return 2.6 + b.niveau * 0.6;
  if (b.type === 'tour-de-garde' || b.type === 'stand-de-tir') return 4;
  return 2.4 + b.niveau * 0.25;
}

/** La tour la plus proche du QG est la tour intérieure (plus grosse) ; les autres sont des tours d'avenue. */
const interieure = (b: Batiment): boolean =>
  TOURS.distances.length > 1 && b.rang === TOURS.distances.length - 1;

/** Côté de la dalle, en mètres ; les tours d'avenue gardent la même empreinte que dans la simulation. */
function coteDe(b: Batiment): number {
  if (b.type !== 'tour') return COTE[BATIMENTS[b.type].taille];
  return interieure(b) ? COTE_TOUR_INTERIEURE : COTE_TOUR;
}

/** Image de la banque : celle du quartier du héros, sinon celle par défaut, ou la tour d'avenue / intérieure. */
function idImage(b: Batiment, heros: string, r: Ressources): string | null {
  if (b.type === 'tour') {
    if (interieure(b)) return 'tour-interieure';
    // la tour par défaut (couleur d'équipe) dès qu'elle est dessinée, sinon l'ancienne tour grise
    return premierDessine(r, [`${DEFAUT}-tour-avenue`]) ?? 'tour-avenue';
  }
  return elementDe(r, quartierDe(heros), b.type);
}

function boite(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  b: Batiment,
  cote: number,
  h: number,
  p: Palette,
): void {
  const r = cote / 2;
  const pt = (x: number, y: number, z: number) => versEcran(cam, decale(cam, b.pos, x, y), z);
  const face = (points: { x: number; y: number }[], couleur: string): void => {
    ctx.beginPath();
    points.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.closePath();
    ctx.fillStyle = couleur;
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,20,30,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
  };
  face([pt(-r, r, 0), pt(r, r, 0), pt(r, r, h), pt(-r, r, h)], assombrit(p.mur, 0.75));
  face([pt(r, -r, 0), pt(r, r, 0), pt(r, r, h), pt(r, -r, h)], p.mur);
  face([pt(-r, -r, h), pt(r, -r, h), pt(r, r, h), pt(-r, r, h)], p.toit);
}

function dalle(ctx: CanvasRenderingContext2D, cam: Camera, b: Batiment, cote: number): void {
  const r = cote / 2 + 0.6;
  const pts = [
    versEcran(cam, { x: b.pos.x - r, y: b.pos.y - r }),
    versEcran(cam, { x: b.pos.x + r, y: b.pos.y - r }),
    versEcran(cam, { x: b.pos.x + r, y: b.pos.y + r }),
    versEcran(cam, { x: b.pos.x - r, y: b.pos.y + r }),
  ];
  ctx.beginPath();
  pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.closePath();
  ctx.fillStyle = '#b9ab8f';
  ctx.fill();
}

/** Icône de la fonction du bâtiment, posée sur le toit. */
function enseigne(ctx: CanvasRenderingContext2D, cam: Camera, b: Batiment, h: number, cote: number): void {
  const c = versEcran(cam, b.pos, h);
  const taille = Math.min(cote, 3.2) * cam.echelle * 0.45;
  ctx.save();
  ctx.translate(c.x - taille / 2, c.y - taille / 2);
  ctx.scale(taille / 24, taille / 24);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(20,20,30,0.7)';
  ctx.stroke(trace(b.type));
  ctx.fillStyle = '#ffffff';
  ctx.fill(trace(b.type), 'evenodd');
  ctx.restore();
}

function tour(ctx: CanvasRenderingContext2D, cam: Camera, b: Batiment, h: number): void {
  const cote = coteDe(b);
  boite(ctx, cam, b, cote, h * 0.8, { toit: '#c8ccd4', mur: '#9aa0aa' });
  boite(ctx, cam, { ...b }, cote * 0.6, h, { toit: COULEURS[b.siege], mur: '#b8bdc6' });
  enseigne(ctx, cam, b, h, cote * 1.6);
}

function varianteImage(b: Batiment): number {
  if (b.type === 'qg') return b.niveau - 1;
  if (b.type === 'tour') return b.pv > b.pvMax * SEUIL_ABIMEE ? 0 : TOUR_ABIMEE;
  return b.niveau - 1; // une image par niveau (1 à 5)
}

function image(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  b: Batiment,
  id: string | null,
  r: Ressources,
  variante = varianteImage(b),
): boolean {
  const brute = id ? imageQuartier(r, id, variante) : null;
  if (!brute) return false;
  const img = estParDefaut(id) ? teinte(brute, COULEURS[b.siege]) : brute;
  const cote = coteDe(b);
  // l'atelier recadre l'image sur le sujet : la dalle en occupe toute la largeur, sa pointe basse est en bas
  const largeur = 2 * cote * cam.echelle;
  const hauteur = (largeur * brute.naturalHeight) / brute.naturalWidth;
  const sud = versEcran(cam, decale(cam, b.pos, cote / 2, cote / 2));
  ctx.drawImage(img, sud.x - largeur / 2, sud.y - hauteur, largeur, hauteur);
  return true;
}

function fanion(ctx: CanvasRenderingContext2D, cam: Camera, b: Batiment, cote: number, h: number): void {
  const pied = versEcran(cam, decale(cam, b.pos, -cote / 2, -cote / 2), h);
  const e = cam.echelle;
  ctx.fillStyle = '#3c3f46';
  ctx.fillRect(pied.x - 1, pied.y - e * 1.6, 2, e * 1.6);
  ctx.fillStyle = COULEURS[b.siege];
  ctx.fillRect(pied.x + 1, pied.y - e * 1.6, e * 0.8, e * 0.5);
}

export function dessineBatiment(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  etat: Etat,
  b: Batiment,
  r: Ressources,
): void {
  const heros = etat.joueurs.find((j) => j.siege === b.siege)?.heros ?? '';
  const cote = coteDe(b);
  const h = hauteurDe(b);
  const id = idImage(b, heros, r);
  if (!image(ctx, cam, b, id, r)) {
    if (b.type === 'tour') tour(ctx, cam, b, h);
    else {
      dalle(ctx, cam, b, cote);
      const p = PALETTES[heros] ?? PALETTE_NEUTRE;
      boite(ctx, cam, b, cote, h, p);
      if (b.type === 'qg' && b.niveau > 1) boite(ctx, cam, b, cote * 0.55, h + b.niveau * 0.8, p);
      enseigne(ctx, cam, b, b.type === 'qg' ? h + b.niveau * 0.8 : h, cote);
    }
  }
  // le fanion porte la couleur de l'équipe, y compris sur les tours (images grises neutres) ; les images par
  // défaut ont déjà leur drapeau à la couleur de l'équipe
  if (estParDefaut(id) && r.quartiers.has(id ?? '')) return;
  if (b.type === 'tour') fanion(ctx, cam, b, 0, h);
  else fanion(ctx, cam, b, cote, b.type === 'qg' ? h : h * 0.6);
}

/** Hauteur du haut du bâtiment, en mètres (pour poser sa barre de vie). */
export const sommet = (b: Batiment): number => hauteurDe(b) + 0 + 1;

/** Variante de quartiers/ruines selon la taille du bâtiment tombé (petites, moyennes, grandes). */
const RUINES = { petit: 0, moyen: 1, grand: 2 } as const;

/** Gravats d'un bâtiment tombé : l'état « Détruite » d'une tour, les ruines de la banque sinon. */
export function dessineRuine(ctx: CanvasRenderingContext2D, cam: Camera, b: Batiment, r: Ressources): void {
  if (b.type !== 'tour') {
    image(ctx, cam, b, 'ruines', r, RUINES[BATIMENTS[b.type].taille]);
    return;
  }
  const id = idImage(b, '', r);
  if (id && (r.quartiers.get(id)?.length ?? 0) > TOUR_DETRUITE) image(ctx, cam, b, id, r, TOUR_DETRUITE);
}
