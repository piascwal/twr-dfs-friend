/* Relief et végétation : rochers, montagnes au sommet enneigé, falaises du bord, arbres. Dessinés en
   pixel art simple tant que la banque n'a pas leurs images (quartiers/relief, quartiers/vegetation). */
import { CASE } from '../donnees/reglages';
import { bruit } from '../simulation/alea';
import { CASES, SOL, TERRAIN } from '../simulation/terrain';
import type { Vec } from '../simulation/types';
import { decale, versEcran, visible, type Camera } from './iso';
import { imageQuartier, type Ressources } from './ressources';

export interface ElementDecor {
  pos: Vec;
  genre: 'roche' | 'arbre';
  /** Hauteur en mètres (rochers) ou variante (arbres). */
  hauteur: number;
  variante: number;
}

const solDe = (cx: number, cy: number): number =>
  cx < 0 || cy < 0 || cx >= CASES || cy >= CASES ? SOL.roche : (TERRAIN[cy * CASES + cx] ?? SOL.herbe);

function hauteurRoche(cx: number, cy: number): number {
  // le bord de la carte reste un muret bas : selon le coin du joueur, il peut être au premier plan
  if (cx === 0 || cy === 0 || cx === CASES - 1 || cy === CASES - 1) return 0.7;
  let voisins = 0;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) if (solDe(cx + dx, cy + dy) === SOL.roche) voisins++;
  return 0.8 + (voisins / 25) * 4.5 + bruit(cx, cy, 5) * 0.8;
}

/** Tous les éléments de relief et de végétation de la carte (fixes). */
export function placeDecor(): ElementDecor[] {
  const liste: ElementDecor[] = [];
  for (let cy = 0; cy < CASES; cy++)
    for (let cx = 0; cx < CASES; cx++) {
      const s = solDe(cx, cy);
      const pos = { x: (cx + 0.5) * CASE, y: (cy + 0.5) * CASE };
      if (s === SOL.roche) liste.push({ pos, genre: 'roche', hauteur: hauteurRoche(cx, cy), variante: 0 });
      if (s === SOL.arbre)
        liste.push({ pos, genre: 'arbre', hauteur: 0, variante: Math.floor(bruit(cx, cy, 9) * 3) });
    }
  return liste;
}

function prisme(ctx: CanvasRenderingContext2D, cam: Camera, d: ElementDecor): void {
  const r = CASE / 2;
  const p = d.pos;
  const h = d.hauteur;
  const pt = (x: number, y: number, z: number): Vec => versEcran(cam, decale(cam, p, x, y), z);
  const [n, e, s, o] = [pt(-r, -r, h), pt(r, -r, h), pt(r, r, h), pt(-r, r, h)];
  const [eb, sb, ob] = [pt(r, -r, 0), pt(r, r, 0), pt(-r, r, 0)];
  const face = (points: Vec[], couleur: string): void => {
    ctx.beginPath();
    points.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.closePath();
    ctx.fillStyle = couleur;
    ctx.fill();
  };
  const neige = h > 3.6;
  face([o, s, sb, ob], '#6b6f78');
  face([s, e, eb, sb], '#868a94');
  face([n, e, s, o], neige ? '#eef3f7' : '#a3a8b1');
  ctx.strokeStyle = '#3c3f46';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const [a, b] of [
    [o, s],
    [s, e],
    [s, sb],
  ] as const) {
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
}

function arbre(ctx: CanvasRenderingContext2D, cam: Camera, d: ElementDecor): void {
  const pied = versEcran(cam, d.pos);
  const e = cam.echelle;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(pied.x, pied.y, e * 0.9, e * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(pied.x - e * 0.15, pied.y - e * 1.1, e * 0.3, e * 1.1);
  if (d.variante === 0) {
    for (const [dx, dy, r, c] of [
      [0, -2.2, 1.1, '#2f6e35'],
      [-0.4, -2.4, 0.7, '#3d8a42'],
      [0.3, -2.7, 0.5, '#57a85a'],
    ] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(pied.x + dx * e, pied.y + dy * e, r * e, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  for (let k = 0; k < 3; k++) {
    ctx.fillStyle = k % 2 ? '#2a6a3c' : '#327a46';
    const base = pied.y - e * (0.8 + k * 0.8);
    const l = e * (1.1 - k * 0.25);
    ctx.beginPath();
    ctx.moveTo(pied.x - l, base);
    ctx.lineTo(pied.x + l, base);
    ctx.lineTo(pied.x, base - e * 1.3);
    ctx.closePath();
    ctx.fill();
  }
}

/** Image de la banque pour l'élément, posée sur sa case, si elle existe. */
function image(ctx: CanvasRenderingContext2D, cam: Camera, d: ElementDecor, r: Ressources): boolean {
  const img =
    d.genre === 'roche'
      ? imageQuartier(r, 'relief', d.hauteur > 3.6 ? 1 : 0)
      : imageQuartier(r, 'vegetation', d.variante === 0 ? 0 : 1);
  if (!img) return false;
  const pied = versEcran(cam, d.pos);
  const largeur = (2 * CASE * cam.echelle) / 0.7;
  const hauteur = (largeur * img.naturalHeight) / img.naturalWidth;
  ctx.drawImage(
    img,
    pied.x - largeur / 2,
    pied.y + (CASE * cam.echelle) / 2 - hauteur * 0.9,
    largeur,
    hauteur,
  );
  return true;
}

export function dessineDecor(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  d: ElementDecor,
  r: Ressources,
): void {
  if (!visible(cam, d.pos, 6) || image(ctx, cam, d, r)) return;
  if (d.genre === 'roche') prisme(ctx, cam, d);
  else arbre(ctx, cam, d);
}
