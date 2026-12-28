/* L'application vue de l'accueil : le bouton pour l'installer (à la place du plein écran, qu'elle a d'office) et
   la petite ligne qui dit si le jeu est prêt hors ligne. Ces éléments sont uniques et se tiennent à jour. */
import { INSTALLE, installe, moyenInstaller, surveilleInstallation } from '../hors-ligne/installation';
import { inscrisVeilleur } from '../hors-ligne/releve';
import { remplisReserve } from '../hors-ligne/reserve';
import { pleinEcran } from '../moteur/ecran';
import { bouton, boutonIcone, couche, el } from './dom';

function marcheASuivre(): void {
  const ecran = el(
    'div',
    { class: 'ecran transparent' },
    el(
      'div',
      { class: 'panneau colonne' },
      el('p', {}, 'Dans Safari, touche Partager, puis « Sur l’écran d’accueil ».'),
      el('p', {}, 'Ouvre ensuite le jeu depuis son icône, une première fois avec du réseau.'),
      bouton('Compris', () => ecran.remove(), 'btn principal'),
    ),
  );
  couche().append(ecran);
}

const installer = boutonIcone(
  'installer',
  'Installer le jeu',
  () => (moyenInstaller() === 'main' ? marcheASuivre() : void installe().then(rafraichis)),
  'btn discret',
);
const plein = boutonIcone('plein-ecran', 'Plein écran', pleinEcran, 'btn discret');
const etat = el('span');

function rafraichis(): void {
  installer.hidden = moyenInstaller() === null;
  plein.hidden = INSTALLE || !installer.hidden;
}

function avance(part: number): void {
  etat.textContent = part >= 1 ? ' · Prêt hors ligne' : ` · Hors ligne : ${Math.floor(part * 100)} %`;
}

export const boutonsAppli = (): HTMLElement[] => [installer, plein];
export const etatHorsLigne = (): HTMLElement => etat;

/** À l'ouverture du jeu ; `libre` dit si on peut télécharger (pas de partie en cours). */
export function prepareAppli(libre: () => boolean): void {
  rafraichis();
  surveilleInstallation(rafraichis);
  void inscrisVeilleur();
  void remplisReserve(libre, avance);
}
