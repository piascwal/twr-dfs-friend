/* Images utilisées par le rendu, chargées une fois au démarrage depuis la banque : personnages, leurs
   planches isométriques, les quartiers (bâtiments, recrues, terrain, effets) et les icônes. */
import { HEROS_AVEC_QUARTIER } from '../donnees/heros';
import {
  chargeAnimations,
  chargeIcones,
  chargePersonnages,
  chargeQuartiers,
  prete,
  type AnimationPlanche,
  type LigneAnimation,
  type Personnage,
} from '../moteur/sprites';

export interface Ressources {
  personnages: Map<string, Personnage>;
  animations: Map<string, Map<string, AnimationPlanche>>;
  quartiers: Map<string, (HTMLImageElement | undefined)[]>;
  /** Planches d'animation des sbires (« <id>-anim ») : leurs images et leurs lignes. */
  animationsQuartiers: Map<string, { images: (HTMLImageElement | undefined)[]; lignes: LigneAnimation[] }>;
  icones: Map<string, string>;
}

export async function chargeRessources(): Promise<Ressources> {
  const [personnages, animations, quartiers, icones] = await Promise.all([
    chargePersonnages(),
    chargeAnimations(),
    chargeQuartiers(),
    chargeIcones(),
  ]);
  const animationsQuartiers = new Map(
    [...quartiers.lignes].map(
      ([id, lignes]) => [id, { images: quartiers.images.get(id) ?? [], lignes }] as const,
    ),
  );
  return { personnages, animations, quartiers: quartiers.images, animationsQuartiers, icones };
}

/** Image prête d'une variante d'un élément de quartier (ou null : le rendu dessine une forme simple). */
export function imageQuartier(r: Ressources, id: string, variante: number): HTMLImageElement | null {
  // la variante demandée, sinon la plus proche en dessous (image pas encore générée)
  const images = r.quartiers.get(id) ?? [];
  for (let i = Math.min(variante, images.length - 1); i >= 0; i--) {
    const img = images[i];
    if (prete(img)) return img;
  }
  return null;
}

/** Préfixe des images de quartier d'un héros, s'il a déjà son quartier dans la banque. */
export const quartierDe = (heros: string): string | null =>
  (HEROS_AVEC_QUARTIER as readonly string[]).includes(heros) ? heros : null;
