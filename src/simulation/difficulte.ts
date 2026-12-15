/* Difficulté du solo et rattrapage : les IA produisent et progressent selon la difficulté choisie, un joueur
   en retard gagne plus d'XP, et les IA se liguent contre un meneur qui s'envole. */
import { DIFFICULTES, DIFFICULTE_NORMALE, RATTRAPAGE } from '../donnees/reglages';
import type { Etat, Joueur, Siege } from './types';

export const reglageDifficulte = (etat: Etat): (typeof DIFFICULTES)[number] =>
  DIFFICULTES[etat.difficulte] ?? DIFFICULTES[DIFFICULTE_NORMALE];

/** Multiplicateur des revenus de ce joueur (seules les IA sont concernées). */
export const facteurProduction = (etat: Etat, j: Joueur): number =>
  j.ia ? reglageDifficulte(etat).production : 1;

const force = (j: Joueur): number => j.niveau + RATTRAPAGE.poidsAge * j.age;

/** Multiplicateur de l'XP de ce joueur : difficulté pour une IA, bonus de retard pour tout le monde. */
export function facteurXp(etat: Etat, j: Joueur): number {
  const premier = Math.max(...etat.joueurs.filter((x) => x.vivant).map((x) => x.niveau));
  const retard = premier - j.niveau >= RATTRAPAGE.ecartNiveaux ? 1 + RATTRAPAGE.bonusXp : 1;
  return retard * (j.ia ? reglageDifficulte(etat).xp : 1);
}

/** Le joueur qui s'envole (assez d'avance sur le deuxième, avec au moins 3 quartiers en vie), sinon null. */
export function meneur(etat: Etat): Siege | null {
  const vivants = etat.joueurs.filter((j) => j.vivant).sort((a, b) => force(b) - force(a));
  const [premier, second] = vivants;
  if (vivants.length < 3 || !premier || !second) return null;
  return force(premier) - force(second) >= RATTRAPAGE.ecartMeneur ? premier.siege : null;
}
