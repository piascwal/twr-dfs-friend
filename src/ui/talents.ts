/* Choix d'un talent quand le héros atteint un palier (niveaux 2, 4, 6, 8, 10) : trois cartes de jeu
   (attaque, défense, équipe), une seule à prendre. Une pastille sur le portrait
   signale le palier : le choix s'ouvre en touchant la tête du héros et y reste tant qu'il n'est pas fait. */
import { PALIERS_TALENTS, TALENTS, type FamilleTalent } from '../donnees/progression';
import type { Heros } from '../simulation/types';
import { icone } from './icones';

const FAMILLES: Record<FamilleTalent, string> = { attaque: 'Attaque', defense: 'Défense', equipe: 'Équipe' };

/** Le palier en attente de choix, ou -1. */
export const palierEnAttente = (h: Heros | undefined): number => h?.talents.indexOf(-1) ?? -1;

export function htmlTalents(palier: number): string {
  const cartes = (TALENTS[palier] ?? [])
    .map(
      (t, k) =>
        `<button class="carte-talent ${t.famille}" data-talent="${palier}:${k}" style="--rang:${k}">
          <span class="famille">${FAMILLES[t.famille]}</span>
          <span class="medaillon">${icone(t.icone)}</span>
          <b>${t.nom}</b>
          <small>${t.texte.replace(/ %/g, '\u00a0%')}</small>
        </button>`,
    )
    .join('');
  return `<button class="rond fermer-talent" data-ferme-talent title="Plus tard">${icone('fermer')}</button><div class="titre-talent"><span class="ruban">${icone('etoile')}Niveau ${PALIERS_TALENTS[palier]}${icone('etoile')}</span><small>Choisis un talent</small></div><div class="cartes">${cartes}</div>`;
}

export function talentChoisi(cible: HTMLElement): { palier: number; choix: number } | null {
  const e = cible.closest<HTMLElement>('[data-talent]');
  if (!e?.dataset.talent) return null;
  const [palier, choix] = e.dataset.talent.split(':').map(Number);
  return { palier: palier ?? 0, choix: choix ?? 0 };
}
