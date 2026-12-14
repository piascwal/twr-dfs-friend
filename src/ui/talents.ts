/* Choix d'un talent quand le héros atteint un palier (niveaux 2, 4, 6, 8, 10) : deux cartes, une seule
   à prendre. Le choix reste proposé tant qu'il n'est pas fait. */
import { PALIERS_TALENTS, TALENTS } from '../donnees/progression';
import type { Heros } from '../simulation/types';
import { icone } from './icones';

/** Le palier en attente de choix, ou -1. */
export const palierEnAttente = (h: Heros | undefined): number => h?.talents.indexOf(-1) ?? -1;

export function htmlTalents(palier: number): string {
  const paire = TALENTS[palier];
  if (!paire) return '';
  const cartes = paire
    .map(
      (t, k) =>
        `<button class="carte-talent" data-talent="${palier}:${k}"><b>${t.nom}</b><small>${t.texte}</small></button>`,
    )
    .join('');
  return `<div class="titre-talent">${icone('etoile')}<span>Niveau ${PALIERS_TALENTS[palier]} : un talent</span></div><div class="cartes">${cartes}</div>`;
}

export function talentChoisi(cible: HTMLElement): { palier: number; choix: number } | null {
  const e = cible.closest<HTMLElement>('[data-talent]');
  if (!e?.dataset.talent) return null;
  const [palier, choix] = e.dataset.talent.split(':').map(Number);
  return { palier: palier ?? 0, choix: choix ?? 0 };
}
