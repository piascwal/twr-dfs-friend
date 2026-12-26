/* Quelle image et quelle taille pour chaque personnage. Les tailles sont en mètres d'écran : un personnage
   est une image dressée face à nous. */
import { MASCOTTES_SORTES } from '../../simulation/mascottes';
import type { GenreUnite } from '../../simulation/types';
import { COS } from '../projection';

export const TAILLE_HEROS = 3.1;
const TAILLE_UNITE = 2.1;
const GRANDEURS: Partial<Record<GenreUnite, number>> = { super: 1.35, chef: 1.6, boss: 2.5, mascotte: 2.25 };

export const tailleUnite = (genre: GenreUnite): number => TAILLE_UNITE * (GRANDEURS[genre] ?? 1);

/** Hauteur dans le monde du sommet d'une image dressée de cette taille (pour poser sa barre de vie). */
export const sommet = (taille: number): number => (taille * 1.04) / COS;

/** Images d'une troupe, de la préférée à celle de repli : un tireur reste un tireur. */
export function imagesTroupe(perso: string, genre: GenreUnite): string[] {
  const noms = genre === 'distance' ? ['recrue-tireur', 'recrue'] : ['recrue'];
  return noms.flatMap((n) => [`${perso}-${n}`, `defaut-${n}`]);
}

/** Image d'une créature neutre : le chef d'un camp de boss reprend celle du boss, en plus petit. */
export function imageNeutre(genre: GenreUnite, sorte: number): string {
  if (genre === 'chef') return 'boss';
  if (genre === 'mascotte') return `mascotte-${MASCOTTES_SORTES[sorte]?.id ?? 'flamant'}`;
  return genre;
}

export const NEUTRES = ['bestiole', 'boss', ...MASCOTTES_SORTES.map((m) => `mascotte-${m.id}`)];
export const estMonstre = (id: string): boolean => id !== 'bestiole';
