/* La projection du jeu : une vue isométrique (sans perspective), plongeante, tournée pour que chaque joueur
   voie sa base à gauche. La carte est peinte d'avance sous ce même angle : tout s'aligne au pixel près. */
import { TAILLE_CARTE } from '../donnees/reglages';
import { positionQg } from '../simulation/carte';
import type { Siege, Vec } from '../simulation/types';

/** Angle de plongée de la vue. */
export const PLONGEE = (45 * Math.PI) / 180;
export const SIN = Math.sin(PLONGEE);
export const COS = Math.cos(PLONGEE);

/** La caméra glisse dans un plan fixe, à cette distance du centre de la carte ; elle voit de `PRES` à `LOIN`. */
export const RECUL = 120;
export const PRES = 1;
export const LOIN = 260;

/** Les axes de l'écran, au sol : vers la droite, et vers le haut. */
export interface Axes {
  droite: Vec;
  devant: Vec;
}

export function axesDe(siege: Siege): Axes {
  const q = positionQg(siege);
  const m = TAILLE_CARTE / 2;
  const droite = { x: Math.sign(m - q.x) * Math.SQRT1_2, y: Math.sign(m - q.y) * Math.SQRT1_2 };
  return { droite, devant: { x: droite.y, y: -droite.x } };
}

/** Direction au sol qui fait presque face à la caméra : portes et foyers des bâtiments se voient. */
export const versNous = ({ devant }: Axes): number => Math.atan2(-devant.x, -devant.y) + 0.4;

/** Position à plat (mètres d'écran, vers la droite et vers le haut) d'un point du monde, depuis le centre. */
export function aPlat({ droite, devant }: Axes, p: Vec, z = 0): Vec {
  const [x, y] = [p.x - TAILLE_CARTE / 2, p.y - TAILLE_CARTE / 2];
  return { x: x * droite.x + y * droite.y, y: (x * devant.x + y * devant.y) * SIN + z * COS };
}

/** Le point du monde à la hauteur `z` qui se voit à cette position à plat. */
export function auSol({ droite, devant }: Axes, { x, y }: Vec, z = 0): Vec {
  const g = (y - z * COS) / SIN;
  return {
    x: TAILLE_CARTE / 2 + droite.x * x + devant.x * g,
    y: TAILLE_CARTE / 2 + droite.y * x + devant.y * g,
  };
}
