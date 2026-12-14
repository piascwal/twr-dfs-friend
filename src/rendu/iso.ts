/* Projection isométrique et caméra : le sol de la carte (x, y en mètres) devient un losange à l'écran.
   Un mètre le long d'un axe du sol vaut `echelle` pixels en largeur et la moitié en hauteur. */
import { TAILLE_CARTE } from '../donnees/reglages';
import type { Vec } from '../simulation/types';

/** Quart de tour de la vue : chaque joueur voit son QG dans le coin gauche de l'écran. */
export type Tour = 0 | 1 | 2 | 3;

export interface Camera {
  /** Point du sol au centre de l'écran. */
  centre: Vec;
  /** Pixels par mètre. */
  echelle: number;
  largeur: number;
  hauteur: number;
  tour: Tour;
}

const MILIEU = TAILLE_CARTE / 2;

/** Un vecteur tourné de `k` quarts de tour. */
export function tourneVec(v: Vec, k: number): Vec {
  switch (((k % 4) + 4) % 4) {
    case 1:
      return { x: -v.y, y: v.x };
    case 2:
      return { x: -v.x, y: -v.y };
    case 3:
      return { x: v.y, y: -v.x };
    default:
      return { x: v.x, y: v.y };
  }
}

/** Un point de la carte tourné de `k` quarts de tour autour du centre de la carte. */
export function tourne(p: Vec, k: number): Vec {
  const v = tourneVec({ x: p.x - MILIEU, y: p.y - MILIEU }, k);
  return { x: v.x + MILIEU, y: v.y + MILIEU };
}

/** Le quart de tour qui place ce point (le QG du joueur) dans le coin gauche du losange. */
export function tourPour(qg: Vec): Tour {
  const tours: Tour[] = [0, 1, 2, 3];
  const gauche = (k: Tour): number => {
    const q = tourne(qg, k);
    return q.x - q.y;
  };
  return tours.reduce((a, b) => (gauche(b) < gauche(a) ? b : a));
}

/** Un point décalé de (dx, dy) selon les axes de l'écran (volumes vus toujours du même côté). */
export const decale = (cam: Camera, p: Vec, dx: number, dy: number): Vec => {
  const v = tourneVec({ x: dx, y: dy }, -cam.tour);
  return { x: p.x + v.x, y: p.y + v.y };
};

/** Échelle adaptée à l'écran : on voit à peu près la même portion de carte partout. */
export const echellePour = (largeur: number, hauteur: number): number =>
  Math.max(10, Math.min(largeur / 56, hauteur / 28));

/** Position à l'écran d'un point du sol, à `z` mètres de hauteur. */
export function versEcran(cam: Camera, sol: Vec, z = 0): Vec {
  const e = cam.echelle;
  const p = tourne(sol, cam.tour);
  const c = tourne(cam.centre, cam.tour);
  return {
    x: cam.largeur / 2 + (p.x - p.y - (c.x - c.y)) * e,
    y: cam.hauteur / 2 + (p.x + p.y - (c.x + c.y)) * (e / 2) - z * e,
  };
}

/** Point du sol sous un point de l'écran. */
export function versSol(cam: Camera, ecranX: number, ecranY: number): Vec {
  const e = cam.echelle;
  const c = tourne(cam.centre, cam.tour);
  const a = (ecranX - cam.largeur / 2) / e + (c.x - c.y);
  const b = ((ecranY - cam.hauteur / 2) * 2) / e + (c.x + c.y);
  return tourne({ x: (a + b) / 2, y: (b - a) / 2 }, -cam.tour);
}

/** Direction du sol pour une direction de l'écran (joystick, flèches) : le haut de l'écran est le nord-ouest. */
export function directionSol(ecran: Vec, tour: Tour): Vec {
  const x = ecran.x + ecran.y * 2;
  const y = -ecran.x + ecran.y * 2;
  const l = Math.hypot(x, y);
  const longueur = Math.min(1, Math.hypot(ecran.x, ecran.y));
  if (l < 1e-6) return { x: 0, y: 0 };
  return tourneVec({ x: (x / l) * longueur, y: (y / l) * longueur }, -tour);
}

export function visible(cam: Camera, p: Vec, marge = 4): boolean {
  const e = versEcran(cam, p);
  const m = marge * cam.echelle;
  return e.x > -m && e.x < cam.largeur + m && e.y > -m && e.y < cam.hauteur + m * 1.5;
}

/** Profondeur d'affichage : ce qui est plus bas à l'écran passe devant. */
export const profondeur = (cam: Camera, p: Vec): number => {
  const q = tourne(p, cam.tour);
  return q.x + q.y;
};
