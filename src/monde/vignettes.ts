/* Les bâtiments et objets peints d'avance (dossier cuisson/) : leur nom dans la banque et leur taille. */
import type { TypeBatiment } from '../simulation/types';

/** Image de chaque bâtiment, et hauteur de son toit en mètres à chaque niveau (pour sa barre de vie). */
const ALLURES: Record<TypeBatiment, { id: string; haut: readonly number[] }> = {
  qg: { id: 'citadelle', haut: [7, 7.6, 9.6, 11.4] },
  atelier: { id: 'forge', haut: [2.8, 4, 5, 6, 6.8] },
  commerce: { id: 'tresor', haut: [3.4, 4.4, 4.6, 5.8, 6.6] },
  caserne: { id: 'halle', haut: [2.4, 3.6, 4.4, 5.4, 6.6] },
  'tour-de-garde': { id: 'vigie', haut: [4.6, 5, 5.8, 6.7, 7.6] },
  'stand-de-tir': { id: 'portail', haut: [2.5, 3.8, 4.4, 5, 5.5] },
  laboratoire: { id: 'observatoire', haut: [3, 3.8, 5, 6, 6.8] },
  monument: { id: 'piedestal', haut: [5.6, 6.1, 6.9, 7.7, 8.6] },
  tour: { id: 'tour', haut: [8.2] },
};

const auPlus = <T>(liste: readonly T[], niveau: number): T =>
  liste[Math.min(liste.length, Math.max(1, niveau)) - 1] as T;
export const toitDe = (type: TypeBatiment, niveau: number): number => auPlus(ALLURES[type].haut, niveau);
/** L'image d'un bâtiment à ce niveau (la citadelle : à cet âge). */
export const vignetteDe = (type: TypeBatiment, niveau: number): string => {
  const { id, haut } = ALLURES[type];
  return type === 'tour' ? id : `${id}-n${Math.min(haut.length, Math.max(1, niveau))}`;
};

/** La statue du héros : hauteur du dessus de son piédestal, et sa taille, à chaque niveau. */
const STATUES = [[1.0, 2.2], [1.3, 2.5], [1.75, 2.9], [2.2, 3.3], [2.7, 3.8]] as const; // prettier-ignore
export const statueDe = (niveau: number): readonly [number, number] => auPlus(STATUES, niveau);

/** Les maisons du village, à l'âge de la base. */
export const maisonDe = (age: number): string => `maison-n${age}`;

/** Objets de la carte qui changent en cours de partie (couleur, présence, taille). */
export const OBJETS = [
  'tour',
  'obelisque',
  'taniere',
  'fontaine',
  'fontaine-vide',
  'coffre',
  'floraison',
  'phare',
  'epineux',
  'autel',
  'emplacement',
  'gravats',
] as const;

/** Volumes que les capacités font surgir du sol, teints par le jeu. */
export const ELANS = ['pic', 'roc'] as const;

/** Toutes les vignettes à peindre. */
export const VIGNETTES: readonly string[] = [
  ...OBJETS,
  ...Object.values(ALLURES)
    .filter((a) => a.id !== 'tour')
    .flatMap((a) => a.haut.map((_, i) => `${a.id}-n${i + 1}`)),
  ...[2, 3, 4].map(maisonDe),
];
