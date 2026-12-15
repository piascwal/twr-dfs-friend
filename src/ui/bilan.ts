/* Bilan de fin de partie : une ligne par joueur (héros, niveau, abattus, tours, bâtiments détruits, dégâts,
   ressources gagnées, objets), le gagnant en tête. Pour comprendre pourquoi on a gagné ou perdu. */
import { COULEURS } from '../donnees/equipes';
import type { Etat, Siege } from '../simulation/types';
import { court } from './couts';
import { icone } from './icones';

export interface LigneBilan {
  nom: string;
  heros: string;
  portrait: string | null;
  couleur: string;
  gagnant: boolean;
  moi: boolean;
  niveau: number;
  abattus: number;
  tours: number;
  detruits: number;
  degats: number;
  gagne: number;
  objets: number;
}

/** Les colonnes : icône, titre (au survol) et valeur. */
const COLONNES: [string, string, (l: LigneBilan) => string][] = [
  ['etoile', 'Niveau', (l) => String(l.niveau)],
  ['degats', 'Abattus', (l) => String(l.abattus)],
  ['tour', 'Tours', (l) => String(l.tours)],
  ['qg', 'Bâtiments', (l) => String(l.detruits)],
  ['impact', 'Dégâts', (l) => court(l.degats)],
  ['argent', 'Gains', (l) => court(l.gagne)],
  ['coffre', 'Objets', (l) => String(l.objets)],
];

/** Dernier état connu du héros de chaque joueur (un joueur éliminé n'a plus de héros sur la carte). */
export type MemoireHeros = Map<Siege, { niveau: number; objets: number }>;

export function retiensHeros(etat: Etat, memoire: MemoireHeros): void {
  for (const h of etat.heros) memoire.set(h.siege, { niveau: h.niveau, objets: h.objets.length });
}

export function lignesBilan(
  etat: Etat,
  moi: Siege,
  memoire: MemoireHeros,
  fiche: { nom: (perso: string) => string; portrait: (perso: string) => string | null },
): LigneBilan[] {
  return etat.joueurs
    .map((j) => {
      const h = memoire.get(j.siege);
      return {
        nom: j.nom,
        heros: fiche.nom(j.heros),
        portrait: fiche.portrait(j.heros),
        couleur: COULEURS[j.siege],
        gagnant: etat.gagnant === j.siege,
        moi: j.siege === moi,
        niveau: h?.niveau ?? 1,
        abattus: j.abattus,
        tours: j.tours,
        detruits: j.detruits,
        degats: j.degats,
        gagne: j.gagne,
        objets: h?.objets ?? 0,
      };
    })
    .sort((a, b) => Number(b.gagnant) - Number(a.gagnant) || b.degats - a.degats);
}

function ligne(l: LigneBilan): string {
  const fond = l.portrait ? ` style="background-image:url('${l.portrait}')"` : '';
  const classe = `ligne-bilan${l.moi ? ' moi' : ''}${l.gagnant ? ' gagnant' : ''}`;
  return `<div class="${classe}" style="--equipe:${l.couleur}">
    <span class="qui"><i class="mini-portrait"${fond}></i>${l.gagnant ? icone('trophee') : ''}<b>${l.heros}</b><small>${l.nom}</small></span>
    ${COLONNES.map(([, , v]) => `<span class="val">${v(l)}</span>`).join('')}</div>`;
}

export function htmlBilan(lignes: readonly LigneBilan[]): string {
  const tete = COLONNES.map(
    ([ico, titre]) => `<span class="val">${icone(ico)}<small>${titre}</small></span>`,
  );
  return `<div class="bilan"><div class="ligne-bilan tete"><span class="qui"></span>${tete.join('')}</div>${lignes.map(ligne).join('')}</div>`;
}
