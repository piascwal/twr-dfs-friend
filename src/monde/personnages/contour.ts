/* Le liseré lumineux d'un héros, aux couleurs de ses effets, le temps d'une capacité ou de son ultime. */
import type { Heros } from '../../simulation/types';
import { recetteDe } from '../effets/recettes';
import type { Figure } from './figures';

export function contourDe(h: Heros): NonNullable<Figure['contour']> {
  const pouvoir = h.pose === 'ultime' || h.pose?.startsWith('capacite');
  const c = recetteDe(h.perso).theme.forte;
  return {
    teinte: [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255],
    force: pouvoir ? 1 : 0,
  };
}
