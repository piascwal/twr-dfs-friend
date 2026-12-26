/* L'icône de chaque capacité : celle dessinée pour ce héros, sinon celle de son genre. */
import { capaciteDe } from '../simulation/capacites';
import type { Heros } from '../simulation/types';
import { icone } from './icones';
import { ICONES_JEU } from './icones-jeu';

export function iconeCapacite(perso: string, numero: number, secours: string): string {
  const cle = `${perso}-${numero}`;
  return icone(cle in ICONES_JEU ? cle : secours);
}

export const iconeCapaciteDe = (h: Heros, numero: number): string =>
  iconeCapacite(h.perso, numero, capaciteDe(h, numero).icone);
