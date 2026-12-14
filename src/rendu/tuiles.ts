/* Tuiles du sol tirées de la banque (quartiers/tuiles : herbe, herbe fleurie, terre, bitume, pavés, eau,
   neige). Chaque image est un bloc isométrique : son losange du dessus couvre la case, son épaisseur
   déborde sur les cases de devant, dessinées ensuite. */
import { SOL } from '../simulation/terrain';
import { prete } from '../moteur/sprites';
import type { Ressources } from './ressources';

/** Variante de quartiers/tuiles pour chaque sol ; un sol absent (pont) garde son dessin en aplats. */
const TUILE: Partial<Record<number, number>> = {
  [SOL.herbe]: 0,
  [SOL.arbre]: 0,
  [SOL.fleurs]: 1,
  [SOL.roche]: 2,
  [SOL.route]: 3,
  [SOL.place]: 4,
  [SOL.eau]: 5,
};
const NOMBRE_TUILES = 7;
/** Opacité au-dessus de laquelle un pixel compte dans la largeur du losange. */
const OPAQUE = 128;

export interface Tuile {
  image: HTMLImageElement;
  /** Hauteur du sommet du losange dans l'image, en fraction de sa largeur. */
  sommet: number;
}

/** Le sommet du losange : la ligne la plus large de l'image en est le milieu, un quart de largeur plus bas. */
function mesure(image: HTMLImageElement): Tuile {
  const w = image.naturalWidth;
  const h = image.naturalHeight;
  const toile = document.createElement('canvas');
  toile.width = w;
  toile.height = h;
  const ctx = toile.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { image, sommet: 0 };
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, w, h);
  let meilleure = 0;
  let milieu = w / 4;
  for (let y = 0; y < h; y++) {
    let n = 0;
    for (let x = 0; x < w; x++) if ((data[(y * w + x) * 4 + 3] ?? 0) > OPAQUE) n++;
    if (n > meilleure) {
      meilleure = n;
      milieu = y;
    }
  }
  return { image, sommet: Math.max(0, (milieu - w / 4) / w) };
}

/** Les tuiles, une fois toutes chargées ; sinon null (le sol reste en aplats de couleur). */
export function tuilesPretes(r: Ressources): (Tuile | null)[] | null {
  const images = r.quartiers.get('tuiles') ?? [];
  if (images.length < NOMBRE_TUILES) return null;
  const pretes = images.filter((img): img is HTMLImageElement => prete(img));
  return pretes.length === images.length ? pretes.map(mesure) : null;
}

/** La tuile d'un sol, si la banque l'a. */
export const tuileDe = (tuiles: readonly (Tuile | null)[] | null, sol: number): Tuile | null => {
  const i = TUILE[sol];
  return i === undefined ? null : (tuiles?.[i] ?? null);
};
