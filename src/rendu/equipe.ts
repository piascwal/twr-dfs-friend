/* Éléments par défaut de la banque (« defaut-… ») : un héros qui n'a pas encore ses bâtiments, ses recrues ou ses
   attaques prend ceux-là. Leur drapeau, leurs toiles et les vêtements d'équipe sont en blanc pur (seul blanc de
   l'image) : on les peint à la couleur de l'équipe, une fois par image et par couleur. */
import type { Ressources } from './ressources';

/** Préfixe des éléments communs à tous les héros. */
export const DEFAUT = 'defaut';

/** Un pixel est « tissu d'équipe » s'il est très clair et presque sans couleur. */
const CLAIR_MIN = 205;
const ECART_MAX = 28;

/** Le premier élément de la liste que la banque a dessiné (image ou planche d'animation), sinon null. */
export function premierDessine(r: Ressources, ids: readonly string[]): string | null {
  return ids.find((id) => r.quartiers.has(id) || r.animationsQuartiers.has(`${id}-anim`)) ?? null;
}

/** L'élément d'un héros s'il l'a, sinon l'élément par défaut (`quartier` : son préfixe s'il a un quartier). */
export const elementDe = (r: Ressources, quartier: string | null, nom: string): string | null =>
  premierDessine(r, quartier ? [`${quartier}-${nom}`, `${DEFAUT}-${nom}`] : [`${DEFAUT}-${nom}`]);

export const estParDefaut = (id: string | null): boolean => id?.startsWith(`${DEFAUT}-`) ?? false;

const teintes = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>();

function rvb(couleur: string): [number, number, number] {
  const n = parseInt(couleur.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Recolore le blanc pur d'une image à la couleur d'une équipe, en gardant ses ombrages. */
export function peintEquipe(pixels: Uint8ClampedArray, couleur: string): void {
  const [cr, cg, cb] = rvb(couleur);
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i]!;
    const g = pixels[i + 1]!;
    const b = pixels[i + 2]!;
    const haut = Math.max(r, g, b);
    if (pixels[i + 3]! === 0 || haut < CLAIR_MIN || haut - Math.min(r, g, b) > ECART_MAX) continue;
    const f = 0.55 + (0.45 * haut) / 255;
    pixels[i] = cr * f;
    pixels[i + 1] = cg * f;
    pixels[i + 2] = cb * f;
  }
}

/** L'image aux couleurs de l'équipe (calculée une fois, puis gardée). */
export function teinte(img: HTMLImageElement, couleur: string): HTMLCanvasElement | HTMLImageElement {
  let parCouleur = teintes.get(img);
  if (!parCouleur) teintes.set(img, (parCouleur = new Map()));
  const deja = parCouleur.get(couleur);
  if (deja) return deja;
  const toile = document.createElement('canvas');
  toile.width = img.naturalWidth;
  toile.height = img.naturalHeight;
  const ctx = toile.getContext('2d', { willReadFrequently: true });
  if (!ctx) return img;
  ctx.drawImage(img, 0, 0);
  const donnees = ctx.getImageData(0, 0, toile.width, toile.height);
  peintEquipe(donnees.data, couleur);
  ctx.putImageData(donnees, 0, 0);
  parCouleur.set(couleur, toile);
  return toile;
}
