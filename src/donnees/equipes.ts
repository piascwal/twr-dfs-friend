/* Couleur de chaque coin de la carte : anneaux sous les pieds, drapeaux, minicarte, projectiles. */
import type { Siege } from '../simulation/types';

export const COULEURS: Record<Siege, string> = {
  0: '#3d9bff',
  1: '#ff4d4d',
  2: '#ffd23d',
  3: '#55d66b',
};

export const NOMS_EQUIPES: Record<Siege, string> = {
  0: 'Bleu',
  1: 'Rouge',
  2: 'Jaune',
  3: 'Vert',
};
