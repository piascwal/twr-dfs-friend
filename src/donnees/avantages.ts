/* Ce que chaque bâtiment apporte au héros : un avantage par niveau. Un seul bâtiment de chaque sorte compte,
   le plus haut ; le perdre au combat fait perdre l'avantage. */
import type { TypeBatiment } from '../simulation/types';
import type { Bonus } from './progression';

interface Avantage {
  cle: keyof Bonus;
  /** Gain par niveau (part). */
  parNiveau: number;
  /** Le gain en toutes lettres, pour ce pourcentage déjà écrit. */
  texte: (v: string) => string;
}

export const AVANTAGES: Partial<Record<TypeBatiment, Avantage>> = {
  atelier: { cle: 'herosDegats', parNiveau: 0.04, texte: (v) => `dégâts +${v} %` },
  commerce: { cle: 'herosVitesse', parNiveau: 0.02, texte: (v) => `vitesse +${v} %` },
  caserne: { cle: 'herosPv', parNiveau: 0.05, texte: (v) => `PV +${v} %` },
  'tour-de-garde': { cle: 'herosRegen', parNiveau: 0.002, texte: (v) => `régénère ${v} % PV/s` },
  'stand-de-tir': { cle: 'ultimeRecharge', parNiveau: 0.05, texte: (v) => `ultime : recharge −${v} %` },
  laboratoire: { cle: 'herosRecharge', parNiveau: 0.04, texte: (v) => `recharges −${v} %` },
  monument: { cle: 'reapparition', parNiveau: 0.06, texte: (v) => `réapparition −${v} %` },
};

const pourcent = (part: number): string => String(Math.round(part * 1000) / 10).replace('.', ',');

/** L'avantage de ce bâtiment à ce niveau, en quelques mots (vide s'il n'en donne pas). */
export function texteAvantage(type: TypeBatiment, niveau: number): string {
  const a = AVANTAGES[type];
  return a ? a.texte(pourcent(a.parNiveau * niveau)) : '';
}
