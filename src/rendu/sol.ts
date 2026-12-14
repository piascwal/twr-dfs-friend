/* Le sol de la carte, dessiné une seule fois en pixel art isométrique (herbe, avenues, rivière, ponts,
   places), puis recopié à chaque image : seule la portion visible est redessinée à l'écran. */
import { CASE, TAILLE_CARTE } from '../donnees/reglages';
import { bruit } from '../simulation/alea';
import { CASES, SOL, TERRAIN } from '../simulation/terrain';
import { tourne, tourneVec, type Camera, type Tour } from './iso';

/** Pixels par mètre du dessin préparé (agrandi ensuite sans lissage). */
export const RESOLUTION_SOL = 8;

const COULEURS: Record<number, [string, string, string]> = {
  [SOL.herbe]: ['#5fa84a', '#6db955', '#4f9440'],
  [SOL.fleurs]: ['#64ad4c', '#f4e06a', '#e889c9'],
  [SOL.route]: ['#8b8f99', '#9da1aa', '#7b7f88'],
  [SOL.eau]: ['#3a86c8', '#5aa4e0', '#2f74b0'],
  [SOL.pont]: ['#a4774a', '#b98b5a', '#8a623a'],
  [SOL.place]: ['#c9b99a', '#d8caae', '#b5a585'],
  [SOL.roche]: ['#5d8f45', '#6a9c50', '#4e7d3a'],
  [SOL.arbre]: ['#4f9440', '#5fa84a', '#447f37'],
};

const solDe = (cx: number, cy: number): number => TERRAIN[cy * CASES + cx] ?? SOL.herbe;

/** Quart de tour de la vue pour lequel on prépare le dessin. */
let tourCourant: Tour = 0;

/** La case (cx, cy) de la carte devient la case tournée du dessin (même rotation que la vue). */
function caseTournee(cx: number, cy: number): { x: number; y: number } {
  const q = tourne({ x: (cx + 0.5) * CASE, y: (cy + 0.5) * CASE }, tourCourant);
  return { x: Math.floor(q.x / CASE), y: Math.floor(q.y / CASE) };
}

/** Coin haut du losange d'une case dans le dessin préparé. */
function coin(cx: number, cy: number): { x: number; y: number } {
  const r = caseTournee(cx, cy);
  return {
    x: (r.x - r.y) * CASE * RESOLUTION_SOL + TAILLE_CARTE * RESOLUTION_SOL,
    y: (r.x + r.y) * CASE * (RESOLUTION_SOL / 2),
  };
}

function losange(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  const c = coin(cx, cy);
  const l = CASE * RESOLUTION_SOL;
  ctx.beginPath();
  ctx.moveTo(c.x, c.y);
  ctx.lineTo(c.x + l, c.y + l / 2);
  ctx.lineTo(c.x, c.y + l);
  ctx.lineTo(c.x - l, c.y + l / 2);
  ctx.closePath();
}

/** Petits pixels de texture, toujours les mêmes pour une case donnée. */
function grain(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  teintes: [string, string, string],
): void {
  const c = coin(cx, cy);
  const l = CASE * RESOLUTION_SOL;
  for (let i = 0; i < 6; i++) {
    const u = bruit(cx, cy, 10 + i) - 0.5;
    const v = bruit(cx, cy, 20 + i) - 0.5;
    const x = Math.round(c.x + (u - v) * l);
    const y = Math.round(c.y + l / 2 + (u + v) * (l / 2));
    ctx.fillStyle = i % 3 === 0 ? teintes[1] : teintes[2];
    ctx.fillRect(x, y, 2, i === 0 && solDe(cx, cy) === SOL.fleurs ? 2 : 1);
  }
}

/** Rive : un liseré clair là où l'eau touche la terre. */
function rive(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  if (solDe(cx, cy) !== SOL.eau) return;
  // voisins des deux bords hauts du losange, à l'écran (selon le quart de tour)
  const voisins = [
    { x: 0, y: -1 },
    { x: -1, y: 0 },
  ].map((v) => {
    const w = tourneVec(v, -tourCourant);
    return solDe(cx + w.x, cy + w.y);
  });
  const c = coin(cx, cy);
  const l = CASE * RESOLUTION_SOL;
  ctx.strokeStyle = '#d9e9a8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (voisins[0] !== SOL.eau && voisins[0] !== SOL.pont) {
    ctx.moveTo(c.x, c.y + 1);
    ctx.lineTo(c.x + l, c.y + l / 2 + 1);
  }
  if (voisins[1] !== SOL.eau && voisins[1] !== SOL.pont) {
    ctx.moveTo(c.x, c.y + 1);
    ctx.lineTo(c.x - l, c.y + l / 2 + 1);
  }
  ctx.stroke();
}

/** Planches du pont et bord des avenues. */
function details(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  const s = solDe(cx, cy);
  if (s !== SOL.pont) return;
  const c = coin(cx, cy);
  const l = CASE * RESOLUTION_SOL;
  ctx.fillStyle = '#6e4a2a';
  for (let k = 1; k < 4; k++)
    ctx.fillRect(Math.round(c.x - l + (k * l) / 2), Math.round(c.y + l / 2 - 1), 1, 3);
}

export function prepareSol(tour: Tour): HTMLCanvasElement {
  tourCourant = tour;
  const toile = document.createElement('canvas');
  toile.width = TAILLE_CARTE * 2 * RESOLUTION_SOL;
  toile.height = TAILLE_CARTE * RESOLUTION_SOL;
  const ctx = toile.getContext('2d');
  if (!ctx) return toile;
  for (let cy = 0; cy < CASES; cy++)
    for (let cx = 0; cx < CASES; cx++) {
      const teintes = COULEURS[solDe(cx, cy)] ?? COULEURS[SOL.herbe]!;
      losange(ctx, cx, cy);
      ctx.fillStyle = teintes[0];
      ctx.fill();
      ctx.strokeStyle = teintes[0];
      ctx.lineWidth = 1;
      ctx.stroke();
      grain(ctx, cx, cy, teintes);
      details(ctx, cx, cy);
    }
  for (let cy = 0; cy < CASES; cy++) for (let cx = 0; cx < CASES; cx++) rive(ctx, cx, cy);
  return toile;
}

/** Recopie la portion visible du sol préparé. */
export function dessineSol(ctx: CanvasRenderingContext2D, cam: Camera, toile: HTMLCanvasElement): void {
  const k = cam.echelle / RESOLUTION_SOL;
  // origine du dessin préparé (coin nord du losange) à l'écran
  const c = tourne(cam.centre, cam.tour);
  const origineX = cam.largeur / 2 - (c.x - c.y) * cam.echelle - TAILLE_CARTE * cam.echelle;
  const origineY = cam.hauteur / 2 - (c.x + c.y) * (cam.echelle / 2);
  ctx.fillStyle = '#1d2a1c';
  ctx.fillRect(0, 0, cam.largeur, cam.hauteur);
  ctx.imageSmoothingEnabled = false;
  const sx = Math.max(0, -origineX / k);
  const sy = Math.max(0, -origineY / k);
  const sw = Math.min(toile.width - sx, cam.largeur / k + 2);
  const sh = Math.min(toile.height - sy, cam.hauteur / k + 2);
  if (sw <= 0 || sh <= 0) return;
  ctx.drawImage(toile, sx, sy, sw, sh, origineX + sx * k, origineY + sy * k, sw * k, sh * k);
}
