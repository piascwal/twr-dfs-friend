/* Le sol de la carte, dessiné une seule fois puis recopié à chaque image (seule la portion visible).
   Il est lisse, façon carte de MOBA : une case de couleur par mètre carré de terrain, agrandie avec
   lissage (les teintes se fondent), puis les avenues tracées comme de vraies routes continues (bas-côtés,
   bitume, ligne médiane dans le sens de la route), les ponts sur la rivière et les places pavées. */
import { CASE, TAILLE_CARTE } from '../donnees/reglages';
import { bruit } from '../simulation/alea';
import { CENTRE, SIEGES, positionQg, troncons } from '../simulation/carte';
import {
  CASES,
  DEMI_RIVIERE,
  DEMI_ROUTE,
  RAYON_PLACE_CENTRE,
  RAYON_PLACE_QG,
  SOL,
  TERRAIN,
  milieuRiviere,
} from '../simulation/terrain';
import { tourne, type Camera, type Tour } from './iso';
import { TEXTURE, motif, solTexture, type Textures } from './textures-sol';

/** Pixels par mètre du dessin préparé (agrandi ensuite avec lissage). */
export const RESOLUTION_SOL = 12;

/** Teinte de chaque sol [r, g, b] ; les avenues ont l'herbe dessous, la route est tracée par-dessus. */
const TEINTES: Record<number, [number, number, number]> = {
  [SOL.herbe]: [104, 170, 78],
  [SOL.fleurs]: [112, 176, 82],
  [SOL.route]: [98, 160, 74],
  [SOL.eau]: [52, 128, 196],
  [SOL.pont]: [52, 128, 196],
  [SOL.place]: [196, 184, 158],
  [SOL.roche]: [92, 140, 72],
  [SOL.arbre]: [84, 146, 66],
};

const NB_TACHES = 2600;
const FLEURS = ['#ffe07a', '#ff9fd0', '#ffffff', '#b7a4ff'];

const ROUTE = { bord: '#d8d0bd', bitume: '#4f535c', ligne: '#f3e7bf', pont: '#a07b52', parapet: '#e9dfc8' };

/** Le terrain en petite image : un pixel par case, légèrement nuancé (le lissage fond les nuances). */
function terrainEnImage(): HTMLCanvasElement {
  const toile = document.createElement('canvas');
  toile.width = CASES;
  toile.height = CASES;
  const ctx = toile.getContext('2d');
  if (!ctx) return toile;
  const image = ctx.createImageData(CASES, CASES);
  for (let i = 0; i < CASES * CASES; i++) {
    const [r, g, b] = TEINTES[TERRAIN[i] ?? 0] ?? [0, 0, 0];
    const cx = i % CASES;
    const cy = Math.floor(i / CASES);
    // nuance douce à grande échelle, plus un léger grain d'une case à l'autre
    const n = (bruit(Math.floor(cx / 6), Math.floor(cy / 6), 41) - 0.5) * 16 + (bruit(cx, cy, 43) - 0.5) * 6;
    image.data.set([r + n, g + n, b + n * 0.5, 255], i * 4);
  }
  ctx.putImageData(image, 0, 0);
  return toile;
}

/** Dessin en coordonnées du sol (mètres) : projection isométrique tournée vers le dessin préparé. */
function repereSol(ctx: CanvasRenderingContext2D, tour: Tour): void {
  const k = RESOLUTION_SOL;
  ctx.setTransform(k, k / 2, -k, k / 2, TAILLE_CARTE * k, 0);
  const m = TAILLE_CARTE / 2;
  ctx.translate(m, m);
  ctx.rotate((tour * Math.PI) / 2);
  ctx.translate(-m, -m);
}

function trace(
  ctx: CanvasRenderingContext2D,
  couleur: string | CanvasPattern,
  largeur: number,
  pointilles: number[] = [],
): void {
  ctx.strokeStyle = couleur;
  ctx.lineWidth = largeur;
  ctx.setLineDash(pointilles);
  ctx.beginPath();
  for (const [a, b] of troncons()) {
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

/** La bande de la rivière, pour n'y dessiner que les ponts. */
function bandeRiviere(ctx: CanvasRenderingContext2D, marge: number): void {
  ctx.beginPath();
  for (let x = 0; x <= TAILLE_CARTE; x++) ctx.lineTo(x, milieuRiviere(x) - DEMI_RIVIERE - marge);
  for (let x = TAILLE_CARTE; x >= 0; x--) ctx.lineTo(x, milieuRiviere(x) + DEMI_RIVIERE + marge);
  ctx.closePath();
}

function places(ctx: CanvasRenderingContext2D, textures: Textures | null): void {
  const centres = [
    { p: CENTRE, r: RAYON_PLACE_CENTRE },
    ...SIEGES.map((s) => ({ p: positionQg(s), r: RAYON_PLACE_QG })),
  ];
  for (const { p, r } of centres) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = textures ? motif(ctx, textures, TEXTURE.paves) : '#cdbf9f';
    ctx.fill();
    ctx.lineWidth = 0.35;
    ctx.strokeStyle = ROUTE.bord;
    ctx.stroke();
  }
}

/** Taches douces d'herbe plus claire ou plus sombre, et quelques fleurs : de la matière sans bruit. */
function nuances(ctx: CanvasRenderingContext2D): void {
  for (let i = 0; i < NB_TACHES; i++) {
    const x = bruit(i, 1, 51) * TAILLE_CARTE;
    const y = bruit(i, 2, 51) * TAILLE_CARTE;
    const sol = TERRAIN[Math.floor(y / CASE) * CASES + Math.floor(x / CASE)];
    if (sol === SOL.eau || sol === SOL.pont || sol === SOL.place) continue;
    const r = 2 + bruit(i, 3, 51) * 5;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, i % 2 ? 'rgba(255,255,200,0.10)' : 'rgba(20,60,10,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    if (sol === SOL.fleurs) {
      ctx.fillStyle = FLEURS[i % FLEURS.length] ?? '#fff';
      ctx.beginPath();
      ctx.arc(x, y, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Les avenues : bas-côtés clairs, bitume, ligne médiane ; sur la rivière, un tablier et ses parapets. */
function avenues(ctx: CanvasRenderingContext2D, textures: Textures | null): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  places(ctx, textures);
  trace(ctx, ROUTE.bord, DEMI_ROUTE * 2 + 0.9);
  ctx.save();
  bandeRiviere(ctx, 0.4);
  ctx.clip();
  ctx.lineCap = 'butt';
  trace(ctx, ROUTE.parapet, DEMI_ROUTE * 2 + 1.4);
  trace(ctx, ROUTE.pont, DEMI_ROUTE * 2 + 0.8);
  ctx.restore();
  trace(ctx, textures ? motif(ctx, textures, TEXTURE.bitume) : ROUTE.bitume, DEMI_ROUTE * 2);
  trace(ctx, ROUTE.ligne, 0.25, [1.6, 1.6]);
}

/** Prépare le sol pour ce quart de tour de la vue, avec les textures de la banque si elles sont prêtes. */
export function prepareSol(tour: Tour, textures: Textures | null = null): HTMLCanvasElement {
  const toile = document.createElement('canvas');
  toile.width = TAILLE_CARTE * 2 * RESOLUTION_SOL;
  toile.height = TAILLE_CARTE * RESOLUTION_SOL;
  const ctx = toile.getContext('2d');
  if (!ctx) return toile;
  repereSol(ctx, tour);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (textures) ctx.drawImage(solTexture(textures), 0, 0, TAILLE_CARTE, TAILLE_CARTE);
  else {
    ctx.drawImage(terrainEnImage(), 0, 0, CASES * CASE, CASES * CASE);
    nuances(ctx);
  }
  avenues(ctx, textures);
  return toile;
}

/** Recopie la portion visible du sol préparé, avec lissage. */
export function dessineSol(ctx: CanvasRenderingContext2D, cam: Camera, toile: HTMLCanvasElement): void {
  const k = cam.echelle / RESOLUTION_SOL;
  // origine du dessin préparé (coin nord du losange) à l'écran
  const c = tourne(cam.centre, cam.tour);
  const origineX = cam.largeur / 2 - (c.x - c.y) * cam.echelle - TAILLE_CARTE * cam.echelle;
  const origineY = cam.hauteur / 2 - (c.x + c.y) * (cam.echelle / 2);
  ctx.fillStyle = '#1d2a1c';
  ctx.fillRect(0, 0, cam.largeur, cam.hauteur);
  ctx.imageSmoothingEnabled = true;
  const sx = Math.max(0, -origineX / k);
  const sy = Math.max(0, -origineY / k);
  const sw = Math.min(toile.width - sx, cam.largeur / k + 2);
  const sh = Math.min(toile.height - sy, cam.hauteur / k + 2);
  if (sw > 0 && sh > 0)
    ctx.drawImage(toile, sx, sy, sw, sh, origineX + sx * k, origineY + sy * k, sw * k, sh * k);
  ctx.imageSmoothingEnabled = false;
}
