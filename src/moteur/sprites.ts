/* Chargement des images copiées depuis sprite-bank (public/sprites/) et lecture de leurs fiches.
   Une image absente n'empêche jamais de jouer : le rendu dessine alors une forme simple. */

const RACINE = './sprites';

export interface FichePersonnage {
  id: string;
  name: string;
  color: string;
  files: Record<string, string>;
  adjust?: Record<string, { s: number; dx: number; dy: number }>;
}

export interface Animation {
  name: string;
  row: number;
  frames: number;
  fps: number;
}

export interface PlancheAnimee {
  image: HTMLImageElement;
  largeur: number;
  hauteur: number;
  animations: Animation[];
}

interface FichePnj {
  height?: number;
  variants: {
    image: string;
    animation?: { sheet: string; frameWidth: number; frameHeight: number; animations: Animation[] };
  }[];
}

interface FicheDecor {
  width: number;
  files: string[];
}

export interface Personnage {
  fiche: FichePersonnage;
  poses: Map<string, HTMLImageElement>;
}

export interface Decor {
  largeur: number;
  images: HTMLImageElement[];
}

const cache = new Map<string, HTMLImageElement>();

/** Image chargée en arrière-plan ; `complete && naturalWidth > 0` dit si elle est prête. */
export function image(chemin: string): HTMLImageElement {
  const connue = cache.get(chemin);
  if (connue) return connue;
  const img = new Image();
  img.decoding = 'async';
  img.src = chemin;
  cache.set(chemin, img);
  return img;
}

export const prete = (img: HTMLImageElement | undefined): img is HTMLImageElement =>
  !!img && img.complete && img.naturalWidth > 0;

async function json<T>(chemin: string): Promise<T | null> {
  try {
    const r = await fetch(chemin);
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

export async function chargePersonnages(): Promise<Map<string, Personnage>> {
  const ids = (await json<string[]>(`${RACINE}/personnages/index.json`)) ?? [];
  const resultat = new Map<string, Personnage>();
  for (const id of ids) {
    const fiche = await json<FichePersonnage>(`${RACINE}/personnages/${id}/character.json`);
    if (!fiche) continue;
    const poses = new Map<string, HTMLImageElement>();
    for (const [pose, fichier] of Object.entries(fiche.files))
      poses.set(pose, image(`${RACINE}/personnages/${id}/${fichier}`));
    resultat.set(id, { fiche, poses });
  }
  return resultat;
}

/** Planches animées d'une famille de PNJ (une par variante qui en a une). */
export async function chargePnj(id: string): Promise<{ hauteur: number; planches: PlancheAnimee[] }> {
  const fiche = await json<FichePnj>(`${RACINE}/pnj/${id}/npc.json`);
  const planches: PlancheAnimee[] = [];
  for (const v of fiche?.variants ?? []) {
    if (!v.animation) continue;
    planches.push({
      image: image(`${RACINE}/pnj/${id}/${v.animation.sheet}`),
      largeur: v.animation.frameWidth,
      hauteur: v.animation.frameHeight,
      animations: v.animation.animations,
    });
  }
  return { hauteur: fiche?.height ?? 20, planches };
}

export async function chargeDecor(id: string): Promise<Decor | null> {
  const fiche = await json<FicheDecor>(`${RACINE}/decor/${id}/prop.json`);
  if (!fiche) return null;
  return { largeur: fiche.width, images: fiche.files.map((f) => image(`${RACINE}/decor/${id}/${f}`)) };
}

const vides = new WeakMap<HTMLImageElement, number>();

/**
 * Part de la hauteur d'une image laissée transparente en bas (les images de décor de la banque ont
 * des marges) : sert à poser l'objet sur ses pieds. Calculée une fois par image.
 */
export function videDuBas(img: HTMLImageElement): number {
  const connu = vides.get(img);
  if (connu !== undefined) return connu;
  let vide = 0;
  try {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.drawImage(img, 0, 0);
      const { data } = ctx.getImageData(0, 0, c.width, c.height);
      let ligne = c.height - 1;
      const opaque = (y: number): boolean => {
        for (let x = 0; x < c.width; x++) if ((data[(y * c.width + x) * 4 + 3] ?? 0) > 16) return true;
        return false;
      };
      while (ligne > 0 && !opaque(ligne)) ligne--;
      vide = (c.height - 1 - ligne) / c.height;
    }
  } catch {
    vide = 0;
  }
  vides.set(img, vide);
  return vide;
}
