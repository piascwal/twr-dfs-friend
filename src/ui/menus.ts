/* Écrans de menu : titre, pause et fin de partie. */
import { pleinEcran } from '../moteur/ecran';
import { bouton, el } from './dom';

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
      bouton('▶ Solo', actions.solo, 'btn principal'),
      bouton('📶 Wi-Fi', actions.wifi),
    ),
    el(
      'div',
      { class: 'coin-haut-gauche rangee' },
      bouton('⚙️', actions.reglages, 'rond', 'Réglages'),
      bouton('⛶', pleinEcran, 'rond', 'Plein écran'),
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
      bouton('▶ Reprendre', reprendre, 'btn principal'),
      bouton('⚙️ Réglages', reglages),
      bouton('🏠 Menu', quitter),
    ),
    bandeauMiseAJour(maj),
  );
}

export function ecranFin(
  victoire: boolean,
  rejouer: (() => void) | null,
  menu: () => void,
  maj: string | null,
): HTMLElement {
  return el(
    'div',
    { class: 'ecran transparent' },
    el('div', { class: 'titre' }, victoire ? '🎉 Victoire !' : '😵 QG détruit'),
    el(
      'div',
      { class: 'rangee' },
      rejouer && bouton('↻ Rejouer', rejouer, 'btn principal'),
      bouton('🏠 Menu', menu, rejouer ? 'btn' : 'btn principal'),
    ),
    bandeauMiseAJour(maj),
  );
}
