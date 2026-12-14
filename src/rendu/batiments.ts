/* Bâtiments du quartier et tours d'avenue : l'image du quartier du héros quand la banque l'a, sinon
   un volume isométrique aux couleurs du quartier, avec l'icône de sa fonction sur le toit. */
import { BATIMENTS } from '../donnees/batiments';
import { COULEURS } from '../donnees/equipes';
import type { Batiment, Etat } from '../simulation/types';
import { trace } from '../ui/icones';
import { versEcran, type Camera } from './iso';
import { imageQuartier, quartierDe, type Ressources } from './ressources';

interface Palette {
  toit: string;
  mur: string;
}

/** Couleurs de chaque quartier, en attendant ses images (chantier, club de boxe, centrale…). */
const PALETTES: Record<string, Palette> = {
  lolo: { toit: '#f2b632', mur: '#d9d4c7' },
  mat: { toit: '#c0392b', mur: '#b5654a' },
  bubu: { toit: '#3d9bff', mur: '#cfd8e3' },
  roulie: { toit: '#f4f7fb', mur: '#8b5a3c' },
  'mar-1': { toit: '#bfe8ff', mur: '#2d4f8f' },
};
const PALETTE_NEUTRE: Palette = { toit: '#8e7cc3', mur: '#e8dcc8' };

const COTE = { grand: 6.4, moyen: 4.4, petit: 3 };

function assombrit(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number): number => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

function hauteurDe(b: Batiment): number {
  if (b.type === 'tour') return b.rang === 1 ? 4.6 : 4;
  if (b.type === 'qg') return 2.6 + b.niveau * 0.6;
  if (b.type === 'tour-de-garde' || b.type === 'stand-de-tir') return 4;
  return 2.4 + b.niveau * 0.25;
}

const coteDe = (b: Batiment): number =>
  b.type === 'tour' ? (b.rang === 1 ? 3.2 : 2.6) : COTE[BATIMENTS[b.type].taille];

function boite(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  b: Batiment,
  cote: number,
  h: number,
  p: Palette,
): void {
  const r = cote / 2;
  const pt = (x: number, y: number, z: number) => versEcran(cam, { x: b.pos.x + x, y: b.pos.y + y }, z);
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
  const haut = versEcran(cam, b.pos, h + 0.4);
  ctx.fillStyle = COULEURS[b.siege];
  ctx.beginPath();
  ctx.arc(haut.x, haut.y, cam.echelle * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

function varianteImage(b: Batiment): number {
  if (b.type === 'qg') return b.niveau - 1;
  if (b.type === 'tour') return b.pv > b.pvMax * 0.6 ? 0 : 1;
  return b.niveau - 1; // une image par niveau (1 à 5)
}

function image(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  b: Batiment,
  heros: string,
  r: Ressources,
): boolean {
  const quartier = quartierDe(heros);
  const id =
    b.type === 'tour'
      ? b.rang === 1
        ? 'tour-interieure'
        : 'tour-avenue'
      : quartier
        ? `${quartier}-${b.type}`
        : null;
  const img = id ? imageQuartier(r, id, varianteImage(b)) : null;
  if (!img) return false;
  const cote = coteDe(b);
  // l'atelier recadre l'image sur le sujet : la dalle en occupe toute la largeur, sa pointe basse est en bas
  const largeur = 2 * cote * cam.echelle;
  const hauteur = (largeur * img.naturalHeight) / img.naturalWidth;
  const sud = versEcran(cam, { x: b.pos.x + cote / 2, y: b.pos.y + cote / 2 });
  ctx.drawImage(img, sud.x - largeur / 2, sud.y - hauteur, largeur, hauteur);
  return true;
}

function fanion(ctx: CanvasRenderingContext2D, cam: Camera, b: Batiment, cote: number, h: number): void {
  const pied = versEcran(cam, { x: b.pos.x - cote / 2, y: b.pos.y - cote / 2 }, h);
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
  if (!image(ctx, cam, b, heros, r)) {
    if (b.type === 'tour') tour(ctx, cam, b, h);
    else {
      dalle(ctx, cam, b, cote);
      const p = PALETTES[heros] ?? PALETTE_NEUTRE;
      boite(ctx, cam, b, cote, h, p);
      if (b.type === 'qg' && b.niveau > 1) boite(ctx, cam, b, cote * 0.55, h + b.niveau * 0.8, p);
      enseigne(ctx, cam, b, b.type === 'qg' ? h + b.niveau * 0.8 : h, cote);
    }
  }
  if (b.type !== 'tour') fanion(ctx, cam, b, cote, b.type === 'qg' ? h : h * 0.6);
}

/** Hauteur du haut du bâtiment, en mètres (pour poser sa barre de vie). */
export const sommet = (b: Batiment): number => hauteurDe(b) + 0 + 1;
