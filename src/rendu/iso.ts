/* Projection isométrique et caméra : le sol de la carte (x, y en mètres) devient un losange à l'écran.
   Un mètre le long d'un axe du sol vaut `echelle` pixels en largeur et la moitié en hauteur. */
import type { Vec } from '../simulation/types';

export interface Camera {
  /** Point du sol au centre de l'écran. */
  centre: Vec;
  /** Pixels par mètre. */
  echelle: number;
  largeur: number;
  hauteur: number;
}

/** Échelle adaptée à l'écran : on voit à peu près la même portion de carte partout. */
export const echellePour = (largeur: number, hauteur: number): number =>
  Math.max(10, Math.min(largeur / 56, hauteur / 28));

/** Position à l'écran d'un point du sol, à `z` mètres de hauteur. */
export function versEcran(cam: Camera, p: Vec, z = 0): Vec {
  const e = cam.echelle;
  return {
    x: cam.largeur / 2 + (p.x - p.y - (cam.centre.x - cam.centre.y)) * e,
    y: cam.hauteur / 2 + (p.x + p.y - (cam.centre.x + cam.centre.y)) * (e / 2) - z * e,
  };
}

/** Point du sol sous un point de l'écran. */
export function versSol(cam: Camera, ecranX: number, ecranY: number): Vec {
  const e = cam.echelle;
  const a = (ecranX - cam.largeur / 2) / e + (cam.centre.x - cam.centre.y);
  const b = ((ecranY - cam.hauteur / 2) * 2) / e + (cam.centre.x + cam.centre.y);
  return { x: (a + b) / 2, y: (b - a) / 2 };
}

/** Direction du sol pour une direction de l'écran (joystick, flèches) : le haut de l'écran est le nord-ouest. */
export function directionSol(ecran: Vec): Vec {
  const x = ecran.x + ecran.y * 2;
  const y = -ecran.x + ecran.y * 2;
  const l = Math.hypot(x, y);
  const longueur = Math.min(1, Math.hypot(ecran.x, ecran.y));
  return l < 1e-6 ? { x: 0, y: 0 } : { x: (x / l) * longueur, y: (y / l) * longueur };
}

export function visible(cam: Camera, p: Vec, marge = 4): boolean {
  const e = versEcran(cam, p);
  const m = marge * cam.echelle;
  return e.x > -m && e.x < cam.largeur + m && e.y > -m && e.y < cam.hauteur + m * 1.5;
}

/** Profondeur d'affichage : ce qui est plus bas à l'écran passe devant. */
export const profondeur = (p: Vec): number => p.x + p.y;
