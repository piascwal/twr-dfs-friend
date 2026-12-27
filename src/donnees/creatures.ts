/* Les créatures neutres : ce que valent chacune d'elles et la composition de chaque sorte de camp. Les plus
   faibles vivent près des bases, les plus fortes vers le centre. */
import type { GenreUnite, SorteCamp } from '../simulation/types';

export interface DefinitionCamp {
  nom: string;
  /** Qui garde le camp ; le premier se tient au milieu s'il est seul de son genre. */
  bande: readonly GenreUnite[];
  /** Secondes avant le retour de la bande une fois vaincue. */
  retour: number;
  /** Grosseur de la tanière. */
  taniere: number;
}

export const CAMPS_SORTES: Record<SorteCamp, DefinitionCamp> = {
  meute: { nom: 'Meute de loups', bande: ['loup', 'loup', 'loup'], retour: 60, taniere: 0.8 },
  toile: { nom: 'Nid d’araignées', bande: ['araignee', 'araignee'], retour: 90, taniere: 1 },
  givre: { nom: 'Antre du dragonnet', bande: ['dragonnet'], retour: 120, taniere: 1.15 },
  repaire: { nom: 'Repaire de la brute', bande: ['chef', 'loup', 'loup'], retour: 120, taniere: 1.25 },
};

/** Les créatures qui reviennent sont plus fortes à mesure que la partie avance (part gagnée par minute). */
export const ENDURCISSEMENT = 0.05;

/** Fontaines : elles soignent vite qui s'y tient, puis se remplissent. */
export const FONTAINES = {
  rayon: 4,
  /** Part des PV rendue par seconde, et secondes de soin dans une fontaine pleine. */
  soin: 0.14,
  reserve: 5,
  /** Secondes pour se remplir une fois vidée. */
  remplissage: 40,
};
