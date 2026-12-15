/* Fiche du QG en deux onglets, en tête de fiche : « Âge » (le passage à l'âge suivant, essentiel)
   et « Boutique » (objets du héros). Une pastille signale qu'on peut payer l'âge suivant. */
import { AGE_MAX, COUTS_AGE } from '../donnees/progression';
import { coutReel, peutPayer } from '../simulation/economie';
import type { Etat, Joueur } from '../simulation/types';
import { blocBoutique } from './boutique';
import { icone } from './icones';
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

const agePayable = (etat: Etat, j: Joueur): boolean => {
  const cout = COUTS_AGE[j.age + 1];
  return j.age < AGE_MAX && !!cout && peutPayer(j, coutReel(etat, j.siege, cout));
};

export function htmlOngletsQg(etat: Etat, j: Joueur): string {
  const bouton = (o: OngletQg, nom: string, ic: string, alerte: boolean): string =>
    `<button class="${o === actif ? 'actif' : ''}" data-onglet-qg="${o}">${icone(ic)}<span>${nom}</span>${alerte ? '<i class="alerte"></i>' : ''}</button>`;
  const contenu = actif === 'age' ? blocAge(etat, j) : blocBoutique(etat, j);
  return `<div class="bascule onglets-qg">${bouton('age', 'Âge', 'age', agePayable(etat, j))}${bouton('boutique', 'Boutique', 'commerce', false)}</div>
    <div class="onglet-qg">${contenu}</div>`;
}
