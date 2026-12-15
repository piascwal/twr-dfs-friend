/* Menu Réglages : son, plein écran, et la liste des commandes (lue dans src/jeu/commandes.ts). */
import { COMMANDES } from '../jeu/commandes';
import { pleinEcran } from '../moteur/ecran';
import { ecris, lis } from '../moteur/stockage';
import { bouton, boutonIcone, el } from './dom';
import { icone } from './icones';

export interface Preferences {
  son: boolean;
  volume: number;
  musique: boolean;
}

const CLE = 'tdf-preferences';

export const chargePreferences = (): Preferences => ({
  son: true,
  volume: 0.7,
  musique: true,
  ...lis<Partial<Preferences>>(CLE, {}),
});

function tableCommandes(): HTMLElement {
  const table = el(
    'table',
    { class: 'table-commandes' },
    el('tr', {}, el('th', {}, ''), el('th', {}, 'Clavier'), el('th', {}, 'Tactile')),
  );
  for (const c of COMMANDES)
    table.append(el('tr', {}, el('td', {}, c.libelle), el('td', {}, c.clavier), el('td', {}, c.tactile)));
  return table;
}

/** Bouton qui allume ou coupe une préférence (icône allumée, icône coupée, libellé). */
function interrupteur(
  prefs: Preferences,
  cle: 'son' | 'musique',
  [allume, eteint, libelle]: [string, string, string],
  change: (p: Preferences) => void,
): HTMLElement {
  const b = boutonIcone(prefs[cle] ? allume : eteint, libelle, () => {
    prefs[cle] = !prefs[cle];
    b.innerHTML = `${icone(prefs[cle] ? allume : eteint)}<span>${libelle}</span>`;
    ecris(CLE, prefs);
    change(prefs);
  });
  return b;
}

/** Écran Réglages ; `change` reçoit chaque modification, `retour` ferme. */
export function ecranReglages(
  prefs: Preferences,
  change: (p: Preferences) => void,
  retour: () => void,
): HTMLElement {
  const son = interrupteur(prefs, 'son', ['son', 'son-coupe', 'Son'], change);
  const musique = interrupteur(prefs, 'musique', ['musique', 'musique-coupee', 'Musique'], change);
  const volume = el('input');
  volume.type = 'range';
  volume.min = '0';
  volume.max = '1';
  volume.step = '0.05';
  volume.value = String(prefs.volume);
  volume.addEventListener('input', () => {
    prefs.volume = Number(volume.value);
    ecris(CLE, prefs);
    change(prefs);
  });
  return el(
    'div',
    { class: 'ecran transparent' },
    el(
      'div',
      { class: 'panneau', style: 'display:flex;flex-direction:column;gap:1.2em;align-items:center' },
      el(
        'div',
        { class: 'reglage' },
        son,
        musique,
        volume,
        boutonIcone('plein-ecran', 'Plein écran', pleinEcran),
      ),
      tableCommandes(),
      el('div', { style: 'opacity:.6;font-size:13px' }, `v${__VERSION__} · ${__COMMIT__}`),
      bouton('Retour', retour, 'btn principal'),
    ),
  );
}
