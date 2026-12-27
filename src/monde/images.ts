/* Chargement des images peintes et des personnages, décodées hors du fil principal pour ne jamais figer le
   jeu, puis données à la carte graphique. */
import { LinearFilter, LinearMipmapLinearFilter, NoColorSpace, Texture } from 'three';

export const RACINE = './sprites';

export async function json<T>(chemin: string): Promise<T | null> {
  try {
    const r = await fetch(`${RACINE}/${chemin}`);
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Fichiers déjà reçus (encore compressés) : une tuile libérée puis revue ne repasse pas par le réseau. */
const recus = new Map<string, Promise<Blob | null>>();

export function fichier(chemin: string, priority: RequestPriority = 'auto'): Promise<Blob | null> {
  const connu = recus.get(chemin);
  if (connu) return connu;
  const promesse = fetch(`${RACINE}/${chemin}`, { priority })
    .then((r) => (r.ok ? r.blob() : null))
    .catch(() => null)
    .then((b) => {
      // échec de réseau : on pourra redemander
      if (!b) recus.delete(chemin);
      return b;
    });
  recus.set(chemin, promesse);
  return promesse;
}

/** Une texture dont les couleurs sont prises telles quelles (les images sont déjà éclairées). */
export function textureDe(image: ImageBitmap | HTMLCanvasElement, reduite = false): Texture {
  const t = new Texture(image);
  t.colorSpace = NoColorSpace;
  t.flipY = false;
  t.generateMipmaps = reduite;
  t.minFilter = reduite ? LinearMipmapLinearFilter : LinearFilter;
  t.magFilter = LinearFilter;
  t.premultiplyAlpha = false;
  if (image instanceof ImageBitmap)
    t.onUpdate = (): void => {
      image.close();
      t.onUpdate = null;
    };
  t.needsUpdate = true;
  return t;
}

/** Image de la banque, première ligne en haut ; `detouree` : couleurs déjà multipliées par la transparence. */
export async function bitmap(chemin: string, detouree: boolean): Promise<ImageBitmap | null> {
  const f = await fichier(chemin);
  if (!f) return null;
  try {
    return await createImageBitmap(f, {
      premultiplyAlpha: detouree ? 'premultiply' : 'none',
      colorSpaceConversion: 'none',
    });
  } catch {
    return null;
  }
}

export async function texture(chemin: string, detouree = false, reduite = false): Promise<Texture | null> {
  const b = await bitmap(chemin, detouree);
  return b && textureDe(b, reduite);
}
