/* Aide des tests : tout ce qui est posé à demeure sur la carte. */
import { ANTENNES, cabaneCamp, CAMPS, LIEUX_BOSS, POINTS_COLIS } from '../src/simulation/carte';
import { LIEUX_FONTAINES, LIEUX_PLANTES, SCENES_MASCOTTE } from '../src/simulation/lieux';
import type { Vec } from '../src/simulation/types';

export const solidesFixes = (): Vec[] => [
  ...CAMPS.map((c) => cabaneCamp(c.pos)),
  ...LIEUX_FONTAINES,
  ...ANTENNES,
  ...POINTS_COLIS,
  ...LIEUX_BOSS,
  ...SCENES_MASCOTTE,
  ...LIEUX_PLANTES.map((p) => p.pos),
];
