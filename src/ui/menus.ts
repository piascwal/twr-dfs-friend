/* Écrans de menu : titre, pause et fin de partie. */
import { metsAJour } from '../hors-ligne/releve';
import { boutonsAppli, etatHorsLigne } from './appli';
import { htmlBilan, type LigneBilan } from './bilan';
import { bouton, boutonIcone, el } from './dom';

export interface ActionsTitre {
  solo: () => void;
  wifi: () => void;
  reglages: () => void;
}

/** Bandeau non bloquant « Nouvelle version » (titre, pause, fin seulement). */
export function bandeauMiseAJour(version: string | null): HTMLElement | null {
  if (!version) return null;
  const b = bouton(
    'Mettre à jour',
    () => {
      b.disabled = true;
      b.textContent = 'Mise à jour…';
      void metsAJour();
    },
    'btn principal',
  );
  return el('div', { class: 'bandeau-maj' }, `Nouvelle version ${version}`, b);
}

export function ecranTitre(actions: ActionsTitre, nouvelleVersion: string | null): HTMLElement {
  return el(
    'div',
    { class: 'ecran accueil' },
    el('div', { class: 'enseigne' }, el('small', {}, 'Tower Defense'), el('b', {}, 'Friends')),
    el(
      'div',
      { class: 'menu' },
      boutonIcone('jouer', 'Partir au combat', actions.solo, 'btn principal grand'),
      boutonIcone('wifi', 'Jouer en Wi-Fi', actions.wifi, 'btn grand'),
      boutonIcone('reglages', 'Réglages', actions.reglages, 'btn discret'),
      ...boutonsAppli(),
    ),
    el('div', { class: 'version' }, `v${__VERSION__}`, etatHorsLigne()),
    bandeauMiseAJour(nouvelleVersion),
  );
}

export function ecranPause(
  reprendre: () => void,
  reglages: () => void,
  quitter: () => void,
  maj: string | null,
): HTMLElement {
  return el(
    'div',
    { class: 'ecran transparent' },
    el('div', { class: 'titre' }, 'Pause'),
    el(
      'div',
      { class: 'rangee' },
      boutonIcone('jouer', 'Reprendre', reprendre, 'btn principal'),
      boutonIcone('reglages', 'Réglages', reglages),
      boutonIcone('qg', 'Menu', quitter),
    ),
    bandeauMiseAJour(maj),
  );
}

function blocBilan(bilan: readonly LigneBilan[]): HTMLElement {
  const bloc = el('div', {});
  bloc.innerHTML = htmlBilan(bilan);
  return bloc.firstElementChild instanceof HTMLElement ? bloc.firstElementChild : bloc;
}

export function ecranFin(
  victoire: boolean,
  bilan: readonly LigneBilan[],
  rejouer: (() => void) | null,
  menu: () => void,
  maj: string | null,
): HTMLElement {
  return el(
    'div',
    { class: 'ecran transparent' },
    el('div', { class: `titre ${victoire ? 'victoire' : 'defaite'}` }, victoire ? 'Victoire' : 'Défaite'),
    blocBilan(bilan),
    el(
      'div',
      { class: 'rangee' },
      rejouer && boutonIcone('rejouer', 'Rejouer', rejouer, 'btn principal'),
      boutonIcone('qg', 'Menu', menu, rejouer ? 'btn' : 'btn principal'),
    ),
    bandeauMiseAJour(maj),
  );
}
