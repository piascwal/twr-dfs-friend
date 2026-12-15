/* Brouillard de guerre (affichage seulement) : on ne voit que ce qui est près de ses héros, recrues et
   bâtiments ; ce qui a déjà été vu reste dessiné en sombre, le reste est presque noir. */
import { CASE, PLANTES } from '../donnees/reglages';
import type { Etat, Siege, Vec } from '../simulation/types';
import { CASES } from '../simulation/terrain';
import { versEcran, type Camera } from './iso';

const VUE = { heros: 14, qg: 18, tour: 13, batiment: 10, unite: 9 };
const OPACITE_EXPLORE = 0.42;
const OPACITE_INCONNU = 0.86;

export interface Brouillard {
  explore: Uint8Array;
  visible: Uint8Array;
  toile: HTMLCanvasElement;
}

export function creeBrouillard(): Brouillard {
  const toile = document.createElement('canvas');
  toile.width = CASES;
  toile.height = CASES;
  return { explore: new Uint8Array(CASES * CASES), visible: new Uint8Array(CASES * CASES), toile };
}

function eclaire(b: Brouillard, p: Vec, rayon: number): void {
  const r = Math.ceil(rayon / CASE);
  const cx = Math.floor(p.x / CASE);
  const cy = Math.floor(p.y / CASE);
  for (let y = Math.max(0, cy - r); y <= Math.min(CASES - 1, cy + r); y++)
    for (let x = Math.max(0, cx - r); x <= Math.min(CASES - 1, cx + r); x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
      b.visible[y * CASES + x] = 1;
      b.explore[y * CASES + x] = 1;
    }
}

/** Rayon dévoilé autour du QG qui tombe en fin de partie. */
const VUE_FIN = 22;

/** Recalcule ce que voit le joueur local (tout, s'il a été éliminé ; et le QG qui tombe en fin de partie). */
export function metAJour(b: Brouillard, etat: Etat, siege: Siege, devoile: Vec | null = null): void {
  const vivant = etat.joueurs.find((j) => j.siege === siege)?.vivant !== false;
  b.visible.fill(vivant ? 0 : 1);
  if (!vivant) b.explore.fill(1);
  for (const h of etat.heros) if (h.siege === siege && h.reapparition <= 0) eclaire(b, h.pos, VUE.heros);
  for (const bat of etat.batiments)
    if (bat.siege === siege)
      eclaire(b, bat.pos, bat.type === 'qg' ? VUE.qg : bat.type === 'tour' ? VUE.tour : VUE.batiment);
  for (const u of etat.unites) if (u.camp === siege) eclaire(b, u.pos, VUE.unite);
  for (const r of etat.reveles) if (r.siege === siege) eclaire(b, r.pos, PLANTES.rayonPhare);
  if (devoile) eclaire(b, devoile, VUE_FIN);
  const ctx = b.toile.getContext('2d');
  if (!ctx) return;
  const image = ctx.createImageData(CASES, CASES);
  for (let i = 0; i < CASES * CASES; i++) {
    const a = b.visible[i] ? 0 : b.explore[i] ? OPACITE_EXPLORE : OPACITE_INCONNU;
    image.data[i * 4] = 8;
    image.data[i * 4 + 1] = 10;
    image.data[i * 4 + 2] = 24;
    image.data[i * 4 + 3] = Math.round(a * 255);
  }
  ctx.putImageData(image, 0, 0);
}

export function estVisible(b: Brouillard, p: Vec): boolean {
  const x = Math.floor(p.x / CASE);
  const y = Math.floor(p.y / CASE);
  return x >= 0 && y >= 0 && x < CASES && y < CASES && b.visible[y * CASES + x] === 1;
}

export function estExplore(b: Brouillard, p: Vec): boolean {
  const x = Math.floor(p.x / CASE);
  const y = Math.floor(p.y / CASE);
  return x >= 0 && y >= 0 && x < CASES && y < CASES && b.explore[y * CASES + x] === 1;
}

/** Pose une image de CASES × CASES pixels (une par case) sur le sol, en losange. */
export function poseSurLeSol(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  toile: HTMLCanvasElement,
  lisse: boolean,
): void {
  // axes de la toile (une case par pixel) à l'écran, quel que soit le quart de tour de la vue
  const o = versEcran(cam, { x: 0, y: 0 });
  const ax = versEcran(cam, { x: CASE, y: 0 });
  const ay = versEcran(cam, { x: 0, y: CASE });
  ctx.save();
  ctx.transform(ax.x - o.x, ax.y - o.y, ay.x - o.x, ay.y - o.y, o.x, o.y);
  ctx.imageSmoothingEnabled = lisse;
  ctx.drawImage(toile, 0, 0);
  ctx.restore();
}

export function dessineBrouillard(ctx: CanvasRenderingContext2D, cam: Camera, b: Brouillard): void {
  poseSurLeSol(ctx, cam, b.toile, true);
}
