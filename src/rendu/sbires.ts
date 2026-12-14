/* Animations des sbires (recrues, bestioles, boss) : planches « <id>-anim » de la banque, jouées image par
   image, et l'élan d'un coup quand il n'y a pas encore de planche. */
import { DUREE_FRAPPE } from '../donnees/reglages';
import { prete } from '../moteur/sprites';
import type { Ressources } from './ressources';

export type Mouvement = 'Marche' | 'Attaque' | 'KO';

/**
 * Image d'un mouvement : `t` en secondes pour une boucle (marche), ou avancement de 0 à 1 pour un coup.
 * null si la planche n'est pas encore dessinée.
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
      const img = planche.images[debut + n];
      return prete(img) ? img : null;
    }
    debut += ligne.frames;
  }
  return null;
}

/** Élan d'un coup (0 au repos, 1 au moment où il porte) d'après le temps restant de la frappe. */
export function elanDeFrappe(frappe: number): number {
  return frappe > 0 ? Math.sin((1 - frappe / DUREE_FRAPPE) * Math.PI) : 0;
}
