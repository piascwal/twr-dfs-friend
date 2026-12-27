/* Quelle image montrer : l'animation d'un héros d'après sa pose, celle d'une troupe d'après ce qu'elle fait.
   Attaque et capacités passent avant tout ; touché et victoire seulement à l'arrêt ; à terre, la chute se
   joue une fois puis s'efface. */
import { DUREE_FRAPPE, HEROS } from '../../donnees/reglages';
import type { Heros } from '../../simulation/types';
import type { Animation, Planche } from './planches';

/** Poses jouées une seule fois depuis leur début, avec leur durée totale dans la simulation. */
const UNE_FOIS: Record<string, number> = {
  touche: HEROS.dureeTouche,
  ko: HEROS.dureeKo,
  victoire: HEROS.dureeVictoire,
};
/** Part de la chute, à la fin, pendant laquelle le héros à terre s'efface. */
const FONDU_KO = 0.3;

/** Il frappe ou lance une capacité. */
export const enAction = (pose: string | null): boolean => !!pose && !(pose in UNE_FOIS);

export interface Image {
  anim: Animation;
  image: number;
  opacite: number;
  /** Élan du corps quand l'image elle-même ne porte pas le coup. */
  elan: number;
}

function demandes(h: Heros, haut: boolean, bouge: boolean): string[] {
  const sens = haut ? 'ne' : 'se';
  if (h.pose === 'ko') return ['ko_se', 'profil'];
  return [
    enAction(h.pose) && h.pose !== 'attaque' ? `${h.pose}_se` : '',
    enAction(h.pose) ? `attaque_${sens}` : '',
    enAction(h.pose) ? 'attaque_se' : '',
    h.pose && !bouge && !enAction(h.pose) ? `${h.pose}_se` : '',
    bouge ? `marche_${sens}` : `repos_${sens}`,
    bouge ? 'marche_se' : 'repos_se',
    'profil',
  ];
}

/** Image d'un héros ; `depuis` : secondes écoulées depuis le début de sa pose. */
export function imageHeros(
  planche: Planche,
  h: Heros,
  haut: boolean,
  bouge: boolean,
  temps: number,
  depuis: number,
): Image | null {
  const nom = demandes(h, haut, bouge).find((n) => n && planche.has(n));
  const anim = nom ? planche.get(nom) : undefined;
  if (!nom || !anim) return null;
  const joueSaPose = !!h.pose && nom.startsWith(h.pose);
  const boucle = Math.floor(temps * anim.fps) % anim.images;
  const duree = h.pose ? UNE_FOIS[h.pose] : undefined;
  const fondu = h.pose === 'ko' ? Math.min(1, h.dureePose / (HEROS.dureeKo * FONDU_KO)) : 1;
  if (duree !== undefined && joueSaPose) {
    const image = Math.min(anim.images - 1, Math.floor((duree - h.dureePose) * anim.fps));
    return { anim, image: Math.max(0, image), opacite: fondu, elan: 0 };
  }
  if (enAction(h.pose)) {
    const dessinee = joueSaPose || nom.startsWith('attaque');
    const image = dessinee ? Math.floor(depuis * anim.fps) % anim.images : boucle;
    return { anim, image, opacite: 1, elan: dessinee ? 0 : Math.max(0, Math.sin(depuis * 14)) };
  }
  return { anim, image: boucle, opacite: fondu, elan: 0 };
}

/** Image d'une troupe ou d'un monstre : `frappe` = temps restant de son coup, `chute` = avancement (0 à 1). */
export function imageUnite(
  planche: Planche,
  temps: number,
  bouge: boolean,
  frappe: number,
  chute: number | null,
): Image | null {
  const nom =
    chute !== null ? 'KO' : frappe > 0 ? 'Attaque' : bouge || !planche.has('Repos') ? 'Marche' : 'Repos';
  const anim = planche.get(nom);
  if (!anim) return null;
  const part = chute ?? (frappe > 0 ? 1 - frappe / DUREE_FRAPPE : null);
  const image =
    part !== null
      ? Math.max(0, Math.min(anim.images - 1, Math.floor(part * anim.images)))
      : bouge || nom === 'Repos'
        ? Math.floor(temps * anim.fps) % anim.images
        : 0;
  return { anim, image, opacite: chute === null ? 1 : Math.min(1, (1 - chute) * 3), elan: 0 };
}
