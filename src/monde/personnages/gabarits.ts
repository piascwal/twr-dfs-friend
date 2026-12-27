/* Quelle image et quelle taille pour chaque personnage. Les tailles sont en mètres d'écran : un personnage
   est une image dressée face à nous. */
import { MASCOTTES_SORTES } from '../../simulation/mascottes';
import type { GenreUnite } from '../../simulation/types';
import { COS } from '../projection';

export const TAILLE_HEROS = 3.1;
const TAILLE_UNITE = 2.1;
const GRANDEURS: Partial<Record<GenreUnite, number>> = {
  super: 1.35,
  loup: 1.1,
  araignee: 1.15,
  dragonnet: 1.7,
  chef: 1.85,
  boss: 3,
  mascotte: 2.25,
};

export const tailleUnite = (genre: GenreUnite): number => TAILLE_UNITE * (GRANDEURS[genre] ?? 1);

/** Hauteur dans le monde du sommet d'une image dressée de cette taille (pour poser sa barre de vie). */
export const sommet = (taille: number): number => (taille * 1.04) / COS;

/** Part de sa taille où se pose la barre de vie d'une créature : les ailes montent plus haut que le corps. */
const CORPS: Partial<Record<GenreUnite, number>> = { boss: 0.72, dragonnet: 0.88 };
export const hautDeBarre = (genre: GenreUnite): number => sommet(tailleUnite(genre)) * (CORPS[genre] ?? 1);

/** Images d'une troupe, de la préférée à celle de repli : un tireur reste un tireur. */
export function imagesTroupe(perso: string, genre: GenreUnite): string[] {
  const noms = genre === 'distance' ? ['recrue-tireur', 'recrue'] : ['recrue'];
  return noms.flatMap((n) => [`${perso}-${n}`, `defaut-${n}`]);
}

/** Image d'une créature neutre. */
export function imageNeutre(genre: GenreUnite, sorte: number): string {
  if (genre === 'mascotte') return `mascotte-${MASCOTTES_SORTES[sorte]?.id ?? 'flamant'}`;
  return SCULPTEES[genre] ?? genre;
}

/** Créatures dessinées dans la banque, puis celles sculptées et photographiées avec la carte. */
export const GARDIENS = MASCOTTES_SORTES.map((m) => `mascotte-${m.id}`);
export const SCULPTEES: Partial<Record<GenreUnite, string>> = {
  loup: 'loup',
  araignee: 'araignee',
  dragonnet: 'dragonnet',
  chef: 'brute',
  boss: 'dragon',
};

/** Grosse créature : sa barre de vie est large et toujours visible. */
export const estGrande = (genre: GenreUnite): boolean =>
  genre === 'boss' || genre === 'mascotte' || genre === 'chef' || genre === 'dragonnet';
