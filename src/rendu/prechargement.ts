/* Préchargement d'une partie : avant d'afficher la carte, on charge et décode les images de quartier qui
   peuvent servir (héros en jeu, éléments par défaut, créatures, effets, décor), pour qu'aucune n'arrive en
   retard pendant le jeu. Les quartiers des héros absents ne sont pas chargés (mémoire du téléphone). */
import { LISTE_HEROS } from '../donnees/heros';
import { demarre, prete } from '../moteur/sprites';
import type { Ressources } from './ressources';

/** Au-delà, la partie démarre quand même : les images restantes arriveront pendant le jeu. */
const ATTENTE_MAX_MS = 20000;

/** Vrai si l'élément appartient au quartier d'un héros qui n'est pas dans la partie. */
function horsPartie(id: string, presents: readonly string[]): boolean {
  return LISTE_HEROS.some((h) => !presents.includes(h.id) && id.startsWith(`${h.id}-`));
}

/** Les images de quartier utiles à une partie entre ces héros. */
export function imagesDeLaPartie(r: Ressources, heros: readonly string[]): HTMLImageElement[] {
  const images: HTMLImageElement[] = [];
  for (const [id, liste] of r.quartiers) {
    if (horsPartie(id, heros)) continue;
    for (const img of liste) if (img) images.push(img);
  }
  return images;
}

/** Charge puis décode une image ; ne rejette jamais (une image absente ne bloque pas la partie). */
async function prepare(img: HTMLImageElement): Promise<void> {
  demarre(img);
  try {
    await img.decode();
  } catch {
    // image en échec : le rendu la remplacera
  }
}

/** Précharge les images d'une partie ; `progres` reçoit l'avancement de 0 à 1. */
export async function prechargePartie(
  r: Ressources,
  heros: readonly string[],
  progres: (part: number) => void,
): Promise<void> {
  const images = imagesDeLaPartie(r, heros);
  const total = images.length;
  if (!total || images.every((img) => prete(img))) return;
  let faites = 0;
  const toutes = Promise.all(
    images.map((img) =>
      prepare(img).then(() => {
        faites++;
        progres(faites / total);
      }),
    ),
  );
  await Promise.race([toutes, new Promise((ok) => setTimeout(ok, ATTENTE_MAX_MS))]);
}
