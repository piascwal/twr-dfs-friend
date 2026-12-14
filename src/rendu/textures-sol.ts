/* Textures de sol de la banque (quartiers/tuiles : carrés peints vus de dessus, raccordables) : le sol est
   d'abord composé vu de dessus, chaque matière répétée en motif et fondue dans ses voisines par un
   masque adouci, puis le dessin isométrique (sol.ts) le projette. Sans les images, sol.ts garde ses teintes. */
import { TAILLE_CARTE } from '../donnees/reglages';
import { prete } from '../moteur/sprites';
import { CASES, DEMI_ROUTE, SOL, TERRAIN } from '../simulation/terrain';
import { masqueSentier, type Bande } from './bords-sentiers';
import type { Ressources } from './ressources';

/** Les textures, dans l'ordre des variantes de la fiche. */
export const TEXTURE = {
  herbe: 0,
  fleurs: 1,
  terre: 2,
  bitume: 3,
  paves: 4,
  eau: 5,
  roche: 6,
  neige: 7,
  sentier: 8,
  sousBois: 9,
  marecage: 10,
  mare: 11,
  berge: 12,
} as const;

/** Texture de remplacement d'une texture facultative pas encore dans la banque. */
const SECOURS: Record<number, number> = {
  [TEXTURE.sentier]: TEXTURE.terre,
  [TEXTURE.sousBois]: TEXTURE.herbe,
  [TEXTURE.marecage]: TEXTURE.terre,
  [TEXTURE.mare]: TEXTURE.eau,
  [TEXTURE.berge]: TEXTURE.terre,
};

/** Les textures sans lesquelles le sol garde ses teintes (les autres ont un secours). */
const ESSENTIELLES = 8;

/** Largeur au sol d'une répétition de chaque texture, en mètres (l'échelle de ses détails). */
const METRES: Record<number, number> = {
  [TEXTURE.herbe]: 7,
  [TEXTURE.fleurs]: 7,
  [TEXTURE.terre]: 7,
  [TEXTURE.bitume]: 6,
  [TEXTURE.paves]: 5,
  [TEXTURE.eau]: 9,
  [TEXTURE.roche]: 8,
  [TEXTURE.neige]: 8,
  [TEXTURE.sentier]: 6,
  [TEXTURE.sousBois]: 7,
  [TEXTURE.marecage]: 8,
  [TEXTURE.mare]: 8,
  [TEXTURE.berge]: 7,
};

/** La matière posée sur chaque sol (les avenues ont l'herbe dessous, la route est tracée par-dessus). */
const MATIERE: Record<number, number> = {
  [SOL.herbe]: TEXTURE.herbe,
  [SOL.fleurs]: TEXTURE.fleurs,
  [SOL.route]: TEXTURE.herbe,
  [SOL.eau]: TEXTURE.eau,
  [SOL.pont]: TEXTURE.eau,
  [SOL.place]: TEXTURE.paves,
  [SOL.roche]: TEXTURE.roche,
  [SOL.arbre]: TEXTURE.herbe,
  [SOL.mare]: TEXTURE.mare,
  [SOL.marais]: TEXTURE.marecage,
};

/** Pixels par mètre du sol vu de dessus. */
const RESOLUTION = 12;

/** Les textures dans l'ordre de TEXTURE ; une texture facultative absente vaut undefined. */
export type Textures = (HTMLImageElement | undefined)[];

/** Les textures prêtes, ou null s'il en manque une (le sol garde alors ses teintes). */
export function texturesSol(r: Ressources): Textures | null {
  const images = r.quartiers.get('tuiles') ?? [];
  const liste = Object.values(TEXTURE).map((i) => {
    const img = images[i];
    return img && prete(img) ? img : undefined;
  });
  return liste.slice(0, ESSENTIELLES).every(Boolean) ? liste : null;
}

/** Le motif répété d'une texture, à l'échelle du sol (le contexte est en mètres). */
export function motif(
  ctx: CanvasRenderingContext2D,
  textures: Textures,
  voulue: number,
): CanvasPattern | string {
  const i = textures[voulue] ? voulue : (SECOURS[voulue] ?? TEXTURE.herbe);
  const img = textures[i];
  const m = img && ctx.createPattern(img, 'repeat');
  if (!img || !m) return '#777';
  const k = (METRES[i] ?? 7) / img.naturalWidth;
  m.setTransform(new DOMMatrix().scale(k, k));
  return m;
}

/** Masque d'une matière : une case par pixel, agrandi avec lissage pour des bords fondus. */
function masque(matiere: number): HTMLCanvasElement {
  const toile = document.createElement('canvas');
  toile.width = CASES;
  toile.height = CASES;
  const ctx = toile.getContext('2d');
  if (!ctx) return toile;
  const image = ctx.createImageData(CASES, CASES);
  for (let i = 0; i < CASES * CASES; i++)
    if (MATIERE[TERRAIN[i] ?? 0] === matiere) image.data.set([255, 255, 255, 255], i * 4);
  ctx.putImageData(image, 0, 0);
  return toile;
}

/** Sous-bois foulé autour des sentiers, puis la terre du sentier, aux bords irréguliers et fondus. */
const BANDES_SENTIER: readonly { bande: Bande; texture: number; opacite: number }[] = [
  {
    bande: { demi: DEMI_ROUTE + 1.6, ampleur: 1.1, fondu: 1.8, graine: 71 },
    texture: TEXTURE.sousBois,
    opacite: 0.6,
  },
  { bande: { demi: DEMI_ROUTE, ampleur: 0.6, fondu: 0.9, graine: 73 }, texture: TEXTURE.sentier, opacite: 1 },
];

/** Pose une texture à travers un masque (le calque sert de brouillon). */
function couche(
  ctx: CanvasRenderingContext2D,
  calque: HTMLCanvasElement,
  forme: HTMLCanvasElement,
  textures: Textures,
  matiere: number,
  opacite = 1,
): void {
  const c = calque.getContext('2d');
  if (!c) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'copy';
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(forme, 0, 0, calque.width, calque.height);
  c.globalCompositeOperation = 'source-in';
  c.scale(RESOLUTION, RESOLUTION);
  c.fillStyle = motif(c, textures, matiere);
  c.fillRect(0, 0, TAILLE_CARTE, TAILLE_CARTE);
  ctx.globalAlpha = opacite;
  ctx.drawImage(calque, 0, 0, TAILLE_CARTE, TAILLE_CARTE);
  ctx.globalAlpha = 1;
}

/** Le sol entier vu de dessus, chaque matière en texture, les sentiers par-dessus. */
export function solTexture(textures: Textures): HTMLCanvasElement {
  const cote = TAILLE_CARTE * RESOLUTION;
  const toile = document.createElement('canvas');
  toile.width = cote;
  toile.height = cote;
  const ctx = toile.getContext('2d');
  if (!ctx) return toile;
  ctx.scale(RESOLUTION, RESOLUTION);
  ctx.fillStyle = motif(ctx, textures, TEXTURE.herbe);
  ctx.fillRect(0, 0, TAILLE_CARTE, TAILLE_CARTE);
  const calque = document.createElement('canvas');
  calque.width = cote;
  calque.height = cote;
  for (const matiere of new Set(Object.values(MATIERE)))
    if (matiere !== TEXTURE.herbe) couche(ctx, calque, masque(matiere), textures, matiere);
  for (const { bande, texture, opacite } of BANDES_SENTIER)
    couche(ctx, calque, masqueSentier(bande), textures, texture, opacite);
  return toile;
}
