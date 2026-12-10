/* Images utilisées par le rendu, chargées une fois au démarrage depuis la banque. */
import type { TypeBatiment } from '../simulation/types';
import {
  chargeDecor,
  chargePersonnages,
  chargePnj,
  type Decor,
  type PlancheAnimee,
  type Personnage,
} from '../moteur/sprites';

/** Image provisoire de la banque pour chaque bâtiment (null : dessin simple en attendant). */
export const DECOR_DES_BATIMENTS: Record<TypeBatiment, string | null> = {
  qg: 'van',
  foodtruck: 'food-duke',
  skateshop: 'stand-skate',
  buvette: 'buvette',
  salle: null,
  sono: 'enceinte-34',
};

/** Largeur affichée de chaque bâtiment au niveau 1, en mètres (les images provisoires n'ont pas la même échelle). */
export const LARGEUR_BATIMENT: Record<TypeBatiment, number> = {
  qg: 7.5,
  foodtruck: 5,
  skateshop: 5.2,
  buvette: 5.2,
  salle: 5,
  sono: 3,
};

export const DECOR_NATURE = ['arbre', 'sapin', 'rocher', 'buisson'] as const;

export interface Ressources {
  personnages: Map<string, Personnage>;
  fetards: PlancheAnimee[];
  /** Hauteur relative des fêtards (un héros mesure environ 21). */
  hauteurFetard: number;
  decors: Map<string, Decor>;
}

export async function chargeRessources(): Promise<Ressources> {
  const ids = [...Object.values(DECOR_DES_BATIMENTS), ...DECOR_NATURE].filter((d): d is string => !!d);
  const [personnages, fetards, decors] = await Promise.all([
    chargePersonnages(),
    chargePnj('fetard'),
    Promise.all(ids.map(async (id) => [id, await chargeDecor(id)] as const)),
  ]);
  const carte = new Map<string, Decor>();
  for (const [id, d] of decors) if (d) carte.set(id, d);
  return { personnages, fetards: fetards.planches, hauteurFetard: fetards.hauteur, decors: carte };
}
