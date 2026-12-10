/* Caméra : suit le héros et convertit les mètres du monde en pixels de l'écran. */
import { TAILLE_CARTE } from '../donnees/reglages';
import type { Vec } from '../simulation/types';

/** Mètres visibles sur la plus petite dimension de l'écran. */
const VUE_METRES = 26;
/** La caméra peut dépasser le bord de la carte de cette marge, pour centrer un QG dans son coin. */
const MARGE_BORD = 8;
/** Taille d'une unité de la banque, en mètres (un héros mesure environ 21 unités). */
export const METRES_PAR_UNITE = 0.105;

export interface Camera {
  centre: Vec;
  /** Pixels CSS par mètre. */
  echelle: number;
  largeur: number;
  hauteur: number;
}

export function cadre(largeur: number, hauteur: number, cible: Vec): Camera {
  const echelle = Math.min(largeur, hauteur) / VUE_METRES;
  const demiL = largeur / echelle / 2;
  const demiH = hauteur / echelle / 2;
  const borne = (v: number, demi: number): number =>
    demi * 2 >= TAILLE_CARTE + MARGE_BORD * 2
      ? TAILLE_CARTE / 2
      : Math.min(TAILLE_CARTE + MARGE_BORD - demi, Math.max(demi - MARGE_BORD, v));
  return { centre: { x: borne(cible.x, demiL), y: borne(cible.y, demiH) }, echelle, largeur, hauteur };
}

export const versEcran = (c: Camera, p: Vec): Vec => ({
  x: (p.x - c.centre.x) * c.echelle + c.largeur / 2,
  y: (p.y - c.centre.y) * c.echelle + c.hauteur / 2,
});

export const versMonde = (c: Camera, p: Vec): Vec => ({
  x: (p.x - c.largeur / 2) / c.echelle + c.centre.x,
  y: (p.y - c.hauteur / 2) / c.echelle + c.centre.y,
});

/** Vrai si un point (avec une marge en mètres) est à l'écran. */
export function visible(c: Camera, p: Vec, marge: number): boolean {
  const e = versEcran(c, p);
  const m = marge * c.echelle;
  return e.x > -m && e.y > -m && e.x < c.largeur + m && e.y < c.hauteur + m;
}
