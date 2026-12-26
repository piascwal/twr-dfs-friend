/* Fiche de la citadelle en deux onglets, en tête de fiche : « Âge » (le passage à l'âge suivant, essentiel)
   et « Boutique » (objets du héros). Une pastille signale un point de niveau à placer. */
import { herosDe } from '../simulation/etat';
import type { Etat, Joueur } from '../simulation/types';
import { blocBoutique } from './boutique';
import { icone } from './icones';
import { htmlPoints } from './points';
import { blocAge } from './quartier-onglets';

type OngletQg = 'age' | 'boutique';
let actif: OngletQg = 'age';

/** Un appui sur un onglet du QG : renvoie true s'il a été pris en compte. */
export function choisitOngletQg(cible: HTMLElement): boolean {
  const o = cible.closest<HTMLElement>('[data-onglet-qg]')?.dataset.ongletQg;
  if (o !== 'age' && o !== 'boutique') return false;
  actif = o;
  return true;
}

export function htmlOngletsQg(etat: Etat, j: Joueur): string {
  const bouton = (o: OngletQg, nom: string, ic: string, alerte: boolean): string =>
    `<button class="${o === actif ? 'actif' : ''}" data-onglet-qg="${o}">${icone(ic)}<span>${nom}</span>${alerte ? '<i class="alerte"></i>' : ''}</button>`;
  const contenu =
    actif === 'age' ? htmlPoints(etat, j, herosDe(etat, j.siege)) + blocAge(j) : blocBoutique(etat, j);
  return `<div class="bascule onglets-qg">${bouton('age', 'Âge', 'age', j.points > 0)}${bouton('boutique', 'Boutique', 'commerce', false)}</div>
    <div class="onglet-qg">${contenu}</div>`;
}
