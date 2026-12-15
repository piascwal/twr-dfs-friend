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

/** Une animation d'une planche de la banque, prête à être jouée. */
export interface AnimationPlanche {
  image: HTMLImageElement;
  largeur: number;
  hauteur: number;
  ligne: number;
  images: number;
  fps: number;
  /** Ligne des pieds et taille d'un personnage debout dans la case, en pixels. */
  sol: number;
  hauteurDebout: number;
}

interface FicheAnimations {
  sheets: Record<
    string,
    {
      file: string;
      frameWidth: number;
      frameHeight: number;
      sol?: number;
      hauteurDebout?: number;
      animations: { name: string; row: number; frames: number; fps: number }[];
    }
  >;
}

/** Un mouvement d'une planche d'animation de quartier (une ligne de la planche). */
export interface LigneAnimation {
  name: string;
  frames: number;
  fps: number;
}

interface FicheElement {
  variants: { file?: string }[];
  rows?: LigneAnimation[];
}

/** Images des éléments de quartier, et les lignes de ceux qui sont des planches d'animation. */
export interface Quartiers {
  images: Map<string, (HTMLImageElement | undefined)[]>;
  lignes: Map<string, LigneAnimation[]>;
}

export interface Personnage {
  fiche: FichePersonnage;
  poses: Map<string, HTMLImageElement>;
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

/** Chemins des images différées, pas encore demandées au réseau. */
const differees = new WeakMap<HTMLImageElement, string>();

/**
 * Image chargée seulement la première fois qu'on la demande (`prete` ou `demarre`) : la banque a des
 * centaines d'images de quartier et un téléphone ne peut pas toutes les garder décodées à la fois.
 */
export function imageDifferee(chemin: string): HTMLImageElement {
  const connue = cache.get(chemin);
  if (connue) return connue;
  const img = new Image();
  img.decoding = 'async';
  differees.set(img, chemin);
  cache.set(chemin, img);
  return img;
}

/** Lance le chargement d'une image différée (sans effet sur une image déjà demandée). */
export function demarre(img: HTMLImageElement): HTMLImageElement {
  const chemin = differees.get(img);
  if (chemin !== undefined) {
    differees.delete(img);
    img.src = chemin;
  }
  return img;
}

export const prete = (img: HTMLImageElement | undefined): img is HTMLImageElement =>
  !!img && demarre(img).complete && img.naturalWidth > 0;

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

/** Animations des personnages qui en ont (planches isométriques), par personnage puis par nom. */
export async function chargeAnimations(): Promise<Map<string, Map<string, AnimationPlanche>>> {
  const ids = (await json<string[]>(`${RACINE}/animations/index.json`)) ?? [];
  const resultat = new Map<string, Map<string, AnimationPlanche>>();
  for (const id of ids) {
    const fiche = await json<FicheAnimations>(`${RACINE}/animations/${id}/animations.json`);
    const anims = new Map<string, AnimationPlanche>();
    for (const p of Object.values(fiche?.sheets ?? {})) {
      const img = image(`${RACINE}/animations/${id}/${p.file}`);
      for (const a of p.animations)
        anims.set(a.name, {
          image: img,
          largeur: p.frameWidth,
          hauteur: p.frameHeight,
          ligne: a.row,
          images: a.frames,
          fps: a.fps,
          sol: p.sol ?? p.frameHeight,
          hauteurDebout: p.hauteurDebout ?? p.frameHeight,
        });
    }
    if (anims.size) resultat.set(id, anims);
  }
  return resultat;
}

/** Images des éléments de quartier déjà dessinés : une par variante (absente si pas encore dessinée). */
export async function chargeQuartiers(): Promise<Quartiers> {
  const ids = (await json<string[]>(`${RACINE}/quartiers/index.json`)) ?? [];
  const resultat = new Map<string, (HTMLImageElement | undefined)[]>();
  const lignes = new Map<string, LigneAnimation[]>();
  await Promise.all(
    ids.map(async (id) => {
      const fiche = await json<FicheElement>(`${RACINE}/quartiers/${id}/element.json`);
      const images = (fiche?.variants ?? []).map((v) =>
        v.file ? imageDifferee(`${RACINE}/quartiers/${id}/${v.file}`) : undefined,
      );
      if (images.some(Boolean)) resultat.set(id, images);
      if (fiche?.rows?.length) lignes.set(id, fiche.rows);
    }),
  );
  return { images: resultat, lignes };
}

/** Icônes de la banque (blanches sur fond transparent), par clé. */
export async function chargeIcones(): Promise<Map<string, string>> {
  const cles = (await json<string[]>(`${RACINE}/icones/index.json`)) ?? [];
  return new Map(cles.map((c) => [c, `${RACINE}/icones/${c}.png`]));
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
