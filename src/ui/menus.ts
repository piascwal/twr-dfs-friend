/* Écrans de menu : titre, pause et fin de partie. */
import { pleinEcran } from '../moteur/ecran';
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
  return el(
    'div',
    { class: 'bandeau-maj' },
    `Nouvelle version ${version}`,
    bouton('Mettre à jour', () => location.reload(), 'btn principal'),
  );
}

export function ecranTitre(actions: ActionsTitre, nouvelleVersion: string | null): HTMLElement {
  return el(
    'div',
    { class: 'ecran' },
    el('div', { class: 'titre' }, 'Tower Defense', el('small', {}, 'Friends')),
    el(
      'div',
      { class: 'rangee' },
      boutonIcone('jouer', 'Solo', actions.solo, 'btn principal'),
      boutonIcone('wifi', 'Wi-Fi', actions.wifi),
    ),
    el(
      'div',
      { class: 'coin-haut-gauche rangee' },
      boutonIcone('reglages', '', actions.reglages, 'rond', 'Réglages'),
      boutonIcone('plein-ecran', '', pleinEcran, 'rond', 'Plein écran'),
    ),
    el('div', { class: 'version' }, `v${__VERSION__}`),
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
    el('div', { class: 'titre' }, victoire ? 'Victoire !' : 'QG détruit'),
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
