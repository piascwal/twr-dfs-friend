/* Masques des sentiers de forêt, vus de dessus : des bords irréguliers et fondus (bruit à deux échelles,
   transition douce), pour que la terre du sentier se mêle à l'herbe comme dans un décor peint. */
import { TAILLE_CARTE } from '../donnees/reglages';
import { bruit } from '../simulation/alea';
import { distanceSegment, troncons } from '../simulation/carte';

/** Pixels par mètre du masque (assez fin pour des bords nets, assez léger pour un calcul unique). */
const PRECISION = 4;

/** Une bande autour des avenues : demi-largeur, ampleur des irrégularités et largeur du fondu (m). */
export interface Bande {
  demi: number;
  ampleur: number;
  fondu: number;
  graine: number;
}

/** Bruit lissé : interpolation douce du bruit d'une grille de pas `pas` mètres. */
function bruitLisse(x: number, y: number, pas: number, graine: number): number {
  const gx = x / pas;
  const gy = y / pas;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = gx - x0;
  const fy = gy - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const haut = bruit(x0, y0, graine) * (1 - sx) + bruit(x0 + 1, y0, graine) * sx;
  const bas = bruit(x0, y0 + 1, graine) * (1 - sx) + bruit(x0 + 1, y0 + 1, graine) * sx;
  return haut * (1 - sy) + bas * sy;
}

/** Opacité du masque en un point : 1 dans la bande, 0 dehors, fondue sur `fondu` mètres. */
function opacite(x: number, y: number, segments: ReturnType<typeof troncons>, b: Bande): number {
  let d = Infinity;
  for (const [a, c] of segments) d = Math.min(d, distanceSegment({ x, y }, a, c));
  if (d > b.demi + b.ampleur + b.fondu) return 0;
  const n = 0.65 * bruitLisse(x, y, 4, b.graine) + 0.35 * bruitLisse(x, y, 1.3, b.graine + 1);
  const bord = b.demi + (n - 0.5) * 2 * b.ampleur;
  return Math.max(0, Math.min(1, 0.5 - (d - bord) / b.fondu));
}

/** Le masque d'une bande sur toute la carte (blanc opaque dans la bande). */
export function masqueSentier(b: Bande): HTMLCanvasElement {
  const cote = TAILLE_CARTE * PRECISION;
  const toile = document.createElement('canvas');
  toile.width = cote;
  toile.height = cote;
  const ctx = toile.getContext('2d');
  if (!ctx) return toile;
  const image = ctx.createImageData(cote, cote);
  const segments = troncons();
  for (let py = 0; py < cote; py++)
    for (let px = 0; px < cote; px++) {
      const a = opacite((px + 0.5) / PRECISION, (py + 0.5) / PRECISION, segments, b);
      if (a > 0) image.data.set([255, 255, 255, Math.round(a * 255)], (py * cote + px) * 4);
    }
  ctx.putImageData(image, 0, 0);
  return toile;
}
