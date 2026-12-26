/* Couleur de chaque coin de la carte : anneaux sous les pieds, drapeaux, minicarte, projectiles. */
import type { Siege } from '../simulation/types';

export const COULEURS: Record<Siege, string> = {
  0: '#3d9bff',
  1: '#ff4d4d',
  2: '#ffd23d',
  3: '#55d66b',
};

/** Les mêmes, plus denses : étoffes et cristaux du monde 3D, que la lumière éclaircit. */
export const COULEURS_3D: Record<Siege, number> = {
  0: 0x0f62e6,
  1: 0xd31f1f,
  2: 0xe8a200,
  3: 0x1fa53c,
};
