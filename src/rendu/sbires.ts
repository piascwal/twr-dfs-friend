/* Animations des sbires (recrues, bestioles, boss) : planches « <id>-anim » de la banque, jouées image par
   image, et l'élan d'un coup quand il n'y a pas encore de planche. */
import { DUREE_FRAPPE } from '../donnees/reglages';
import { prete } from '../moteur/sprites';
import type { Ressources } from './ressources';

export type Mouvement = 'Marche' | 'Attaque' | 'KO';

/** Première image prête en partant de `n` (puis les suivantes, en boucle) parmi `images`. */
function procheDe(images: (HTMLImageElement | undefined)[], n: number): HTMLImageElement | null {
  for (let i = 0; i < images.length; i++) {
    const img = images[(n + i) % images.length];
    if (prete(img)) return img;
  }
  return null;
}

/**
 * Image d'un mouvement : `t` en secondes pour une boucle (marche), ou avancement de 0 à 1 pour un coup.
 * Une image pas encore chargée est remplacée par la plus proche du même mouvement, puis de la planche :
 * jamais par l'image fixe, d'une autre taille. null seulement si aucune image de la planche n'est prête.
 */
export function imageAnimee(
  r: Ressources,
  id: string,
  mouvement: Mouvement,
  t: number,
): HTMLImageElement | null {
  const planche = r.animationsQuartiers.get(`${id}-anim`);
  if (!planche) return null;
  let debut = 0;
  for (const ligne of planche.lignes) {
    if (ligne.name === mouvement) {
      const n =
        mouvement === 'Marche'
          ? Math.floor(t * ligne.fps) % ligne.frames
          : Math.min(ligne.frames - 1, Math.floor(Math.max(0, t) * ligne.frames));
      const images = planche.images.slice(debut, debut + ligne.frames);
      return procheDe(images, n) ?? procheDe(planche.images, debut + n);
    }
    debut += ligne.frames;
  }
  return procheDe(planche.images, 0);
}

/** Vrai si l'unité a une planche d'animation dans la banque (dessinée ou non). */
export const aUnePlanche = (r: Ressources, id: string): boolean =>
  (r.animationsQuartiers.get(`${id}-anim`)?.images ?? []).some(Boolean);

/** Élan d'un coup (0 au repos, 1 au moment où il porte) d'après le temps restant de la frappe. */
export function elanDeFrappe(frappe: number): number {
  return frappe > 0 ? Math.sin((1 - frappe / DUREE_FRAPPE) * Math.PI) : 0;
}
