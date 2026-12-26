/* Bruitages du jeu : un petit son synthétisé par événement de la simulation. */
import type { Note } from '../moteur/audio';
import type { Son } from '../simulation/types';

export const SONS: Record<Son, Note> = {
  coup: { de: 220, a: 90, duree: 0.08, forme: 'square', volume: 0.08 },
  tir: { de: 90, a: 50, duree: 0.15, forme: 'sawtooth', volume: 0.1 },
  capacite: { de: 300, a: 900, duree: 0.2, forme: 'triangle', volume: 0.25 },
  construction: { de: 500, a: 1000, duree: 0.15, forme: 'square', volume: 0.15 },
  effondrement: { de: 160, a: 30, duree: 0.6, forme: 'sawtooth', volume: 0.3 },
  vague: { de: 440, a: 660, duree: 0.25, forme: 'triangle', volume: 0.2 },
  chute: { de: 400, a: 80, duree: 0.5, forme: 'triangle', volume: 0.3 },
  niveau: { de: 520, a: 1040, duree: 0.3, forme: 'triangle', volume: 0.22 },
  coffre: { de: 700, a: 1400, duree: 0.2, forme: 'square', volume: 0.15 },
};

/** Alerte : un de ses bâtiments est attaqué hors de l'écran (deux notes graves). */
export const SON_ALERTE: Note = { de: 620, a: 380, duree: 0.28, forme: 'square', volume: 0.18 };

/** Petit clic quand on touche un emplacement ou un bâtiment (sa fiche s'ouvre). */
export const SON_CLIC: Note = { de: 1400, a: 900, duree: 0.05, forme: 'square', volume: 0.12 };

/** Ordre donné au héros (clic sur la carte ou sur un ennemi). */
export const SON_ORDRE: Note = { de: 320, a: 210, duree: 0.07, forme: 'triangle', volume: 0.14 };
