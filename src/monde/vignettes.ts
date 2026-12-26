/* Les bâtiments et objets peints d'avance (dossier cuisson/) : leur nom dans la banque et leur taille. */
import type { TypeBatiment } from '../simulation/types';

/** Image de chaque bâtiment, et hauteur de son toit en mètres (pour sa barre de vie). */
export const ALLURES: Record<TypeBatiment, { id: string; haut: number }> = {
  qg: { id: 'citadelle', haut: 9.5 },
  atelier: { id: 'forge', haut: 5.4 },
  commerce: { id: 'tresor', haut: 4.6 },
  caserne: { id: 'halle', haut: 5 },
  'tour-de-garde': { id: 'vigie', haut: 6 },
  'stand-de-tir': { id: 'portail', haut: 4.8 },
  laboratoire: { id: 'observatoire', haut: 5.6 },
  monument: { id: 'piedestal', haut: 6.4 },
  tour: { id: 'tour', haut: 8.2 },
};

/** Niveau 1, puis 2 et 3, puis 4 et 5. */
export const palierDe = (niveau: number): 0 | 1 | 2 => (niveau >= 4 ? 2 : niveau >= 2 ? 1 : 0);
export const vignetteDe = (type: TypeBatiment, niveau: number): string =>
  type === 'tour' ? 'tour' : `${ALLURES[type].id}-${palierDe(niveau)}`;

/** Objets de la carte qui changent en cours de partie (couleur, présence, taille). */
export const OBJETS = [
  'tour',
  'obelisque',
  'taniere',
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
    .flatMap((a) => [0, 1, 2].map((p) => `${a.id}-${p}`)),
];
