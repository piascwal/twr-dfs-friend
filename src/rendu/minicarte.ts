/* Minicarte en losange, en haut à droite : terrain, brouillard, bâtiments, recrues et héros visibles,
   et le cadre de ce que montre l'écran. */
import { cabaneCamp } from '../simulation/carte';
import { cachePour } from '../simulation/lieux';
import type { Ping } from './alertes';
import { COULEURS } from '../donnees/equipes';
import { TAILLE_CARTE } from '../donnees/reglages';
import type { Etat, Siege, Vec } from '../simulation/types';
import { CASES, SOL, TERRAIN } from '../simulation/terrain';
import { estExplore, estVisible, poseSurLeSol, type Brouillard } from './brouillard';
import { versEcran, versSol, type Camera } from './iso';

const TEINTES: Record<number, [number, number, number]> = {
  [SOL.herbe]: [95, 168, 74],
  [SOL.fleurs]: [100, 173, 76],
  [SOL.route]: [150, 153, 160],
  [SOL.eau]: [58, 134, 200],
  [SOL.pont]: [164, 119, 74],
  [SOL.place]: [201, 185, 154],
  [SOL.roche]: [120, 124, 132],
  [SOL.arbre]: [60, 120, 55],
};

export function prepareMinicarte(): HTMLCanvasElement {
  const toile = document.createElement('canvas');
  toile.width = CASES;
  toile.height = CASES;
  const ctx = toile.getContext('2d');
  if (!ctx) return toile;
  const image = ctx.createImageData(CASES, CASES);
  for (let i = 0; i < CASES * CASES; i++) {
    const [r, g, b] = TEINTES[TERRAIN[i] ?? 0] ?? [0, 0, 0];
    image.data.set([r, g, b, 255], i * 4);
  }
  ctx.putImageData(image, 0, 0);
  return toile;
}

/** Largeur de la minicarte selon l'écran (elle fait deux fois sa hauteur). */
export const largeurMinicarte = (largeur: number, hauteur: number): number =>
  Math.round(Math.max(130, Math.min(240, Math.min(largeur * 0.24, hauteur * 0.5))));

export const MARGE_MINICARTE = 8;

function point(ctx: CanvasRenderingContext2D, mini: Camera, p: Vec, taille: number, couleur: string): void {
  const e = versEcran(mini, p);
  ctx.fillStyle = couleur;
  ctx.fillRect(Math.round(e.x - taille / 2), Math.round(e.y - taille / 2), taille, taille);
}

function cadreEcran(ctx: CanvasRenderingContext2D, mini: Camera, cam: Camera): void {
  const coins = [
    versSol(cam, 0, 0),
    versSol(cam, cam.largeur, 0),
    versSol(cam, cam.largeur, cam.hauteur),
    versSol(cam, 0, cam.hauteur),
  ].map((p) => versEcran(mini, p));
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  coins.forEach((c, i) => (i ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y)));
  ctx.closePath();
  ctx.stroke();
}

/** La caméra de la minicarte, et sa position à l'écran (coin haut gauche). */
function cameraMinicarte(cam: Pick<Camera, 'largeur' | 'hauteur' | 'tour'>): {
  mini: Camera;
  x: number;
  y: number;
} {
  const l = largeurMinicarte(cam.largeur, cam.hauteur);
  const mini: Camera = {
    centre: { x: TAILLE_CARTE / 2, y: TAILLE_CARTE / 2 },
    echelle: l / (2 * TAILLE_CARTE),
    largeur: l,
    hauteur: l / 2,
    tour: cam.tour,
  };
  return { mini, x: cam.largeur - l - MARGE_MINICARTE, y: MARGE_MINICARTE };
}

/** Le point de la carte sous ce point de l'écran, s'il tombe sur la minicarte. */
export function solSousMinicarte(cam: Camera, x: number, y: number): Vec | null {
  const { mini, x: ox, y: oy } = cameraMinicarte(cam);
  const p = versSol(mini, x - ox, y - oy);
  const dedans = p.x >= 0 && p.y >= 0 && p.x <= TAILLE_CARTE && p.y <= TAILLE_CARTE;
  return dedans ? p : null;
}

export function dessineMinicarte(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  etat: Etat,
  siege: Siege,
  terrain: HTMLCanvasElement,
  b: Brouillard,
  pings: readonly Ping[] = [],
  temps = 0,
): void {
  const { mini, x, y } = cameraMinicarte(cam);
  ctx.save();
  ctx.translate(x, y);
  poseSurLeSol(ctx, mini, terrain, false);
  poseSurLeSol(ctx, mini, b.toile, true);
  for (const bat of etat.batiments)
    if (bat.siege === siege || estExplore(b, bat.pos))
      point(ctx, mini, bat.pos, bat.type === 'qg' ? 7 : 4, COULEURS[bat.siege]);
  for (const u of etat.unites)
    if (u.camp !== -1 && (u.camp === siege || estVisible(b, u.pos)))
      point(ctx, mini, u.pos, 2, COULEURS[u.camp]);
  for (const c of etat.coffres) if (estExplore(b, c.pos)) point(ctx, mini, c.pos, 4, '#ffcf5a');
  for (const h of etat.heros)
    if (h.reapparition <= 0 && (h.siege === siege || estVisible(b, h.pos)) && !cachePour(etat, h, siege)) {
      point(ctx, mini, h.pos, 7, '#ffffff');
      point(ctx, mini, h.pos, 5, COULEURS[h.siege]);
    }
  for (const c of etat.camps)
    if (estExplore(b, c.pos)) point(ctx, mini, cabaneCamp(c.pos), 3, c.retour > 0 ? '#7d828c' : '#e9a23b');
  for (const p of pings) {
    const age = (temps - p.depuis) % 1;
    point(ctx, mini, p.pos, 5 + age * 14, `rgba(255,60,60,${(1 - age).toFixed(2)})`);
    point(ctx, mini, p.pos, 5, '#ff3c3c');
  }
  cadreEcran(ctx, mini, cam);
  ctx.restore();
}
