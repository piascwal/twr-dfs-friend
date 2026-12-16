/* Choix de l'animation d'un héros dans ses planches isométriques, et de l'image à montrer.
   Attaque et capacités passent avant tout ; touché et victoire seulement à l'arrêt (en marchant, on
   garde la marche) ; à terre, la ligne KO se joue une fois puis reste sur sa dernière image. */
import { HEROS } from '../donnees/reglages';
import { prete, type AnimationPlanche } from '../moteur/sprites';
import type { Heros } from '../simulation/types';

/** Poses jouées une seule fois depuis leur début, avec leur durée totale dans la simulation. */
const UNE_FOIS: Record<string, number> = {
  touche: HEROS.dureeTouche,
  ko: HEROS.dureeKo,
  victoire: HEROS.dureeVictoire,
};

/** Part de la pose KO, à la fin, pendant laquelle le héros à terre s'efface. */
const FONDU_KO = 0.3;

const enAction = (pose: string | null): boolean => !!pose && !(pose in UNE_FOIS);

function demandes(h: Heros, haut: boolean): string[] {
  const sens = haut ? 'ne' : 'se';
  if (h.reapparition > 0) return h.pose === 'ko' ? ['ko_se'] : [];
  const bouge = h.direction.x !== 0 || h.direction.y !== 0;
  const pose = h.pose && !bouge && !enAction(h.pose) ? `${h.pose}_se` : '';
  return [
    enAction(h.pose) && h.pose !== 'attaque' ? `${h.pose}_se` : '',
    enAction(h.pose) ? `attaque_${sens}` : '',
    enAction(h.pose) ? 'attaque_se' : '',
    pose,
    bouge ? `marche_${sens}` : `repos_${sens}`,
    bouge ? 'marche_se' : 'repos_se',
  ];
}

export interface PoseDessinee {
  anim: AnimationPlanche;
  /** Numéro de l'image dans la ligne. */
  image: number;
  opacite: number;
}

/** L'animation à jouer et son image (`undefined` : rien à montrer avec les planches). */
export function poseDe(
  anims: Map<string, AnimationPlanche>,
  h: Heros,
  haut: boolean,
  temps: number,
): PoseDessinee | undefined {
  for (const nom of demandes(h, haut)) {
    const a = nom ? anims.get(nom) : undefined;
    if (!a || !prete(a.image)) continue;
    const duree = h.pose ? UNE_FOIS[h.pose] : undefined;
    if (duree === undefined || !nom.startsWith(h.pose ?? '')) {
      return { anim: a, image: Math.floor(temps * a.fps) % a.images, opacite: 1 };
    }
    const ecoule = duree - h.dureePose;
    const image = Math.min(a.images - 1, Math.floor(ecoule * a.fps));
    const fondu = h.pose === 'ko' ? Math.min(1, h.dureePose / (duree * FONDU_KO)) : 1;
    return { anim: a, image, opacite: fondu };
  }
  return undefined;
}

/** Sans planche : le sprite de profil s'élance seulement pour l'attaque et les capacités. */
export const elanSansPlanche = (h: Heros, temps: number): number =>
  enAction(h.pose) ? Math.max(0, Math.sin(temps * 16)) : 0;
