/* Choix du héros parmi les personnages de Fighting Friends (portraits de la banque). */
import { FAMILLES, LISTE_HEROS, NOMS_QUARTIERS, herosParId, type Capacite } from '../donnees/heros';
import type { Personnage } from '../moteur/sprites';
import { bouton, boutonIcone, el } from './dom';
import { icone } from './icones';

export interface Bascule {
  libelles: readonly string[];
  valeur: number;
  change: (i: number) => void;
}

export interface OptionsChoix {
  personnages: Map<string, Personnage>;
  initial: string;
  /** Bascules facultatives sous la grille (ex. 1 contre 1 / 4 joueurs, difficulté). */
  bascules?: Bascule[];
  valider: { libelle: string; action: (heros: string) => void };
  retour: () => void;
}

function fiche(id: string, personnages: Map<string, Personnage>): HTMLElement {
  const def = herosParId(id);
  const nom = personnages.get(id)?.fiche.name ?? id.toUpperCase();
  return el(
    'div',
    { class: 'fiche-heros' },
    el('b', {}, nom),
    el('span', {}, `${FAMILLES[def.famille].nom} · ${def.style} · ${NOMS_QUARTIERS[id] ?? ''}`),
    ...[...def.capacites, def.ultime].map((c, i) => capa(c, i === 2)),
  );
}

function capa(c: Capacite, ultime: boolean): HTMLElement {
  const e = el('span', { class: ultime ? 'capa ultime' : 'capa' });
  e.innerHTML = icone(c.icone);
  e.append(c.nom);
  return e;
}

function bascule(b: Bascule): HTMLElement {
  const zone = el('div', { class: 'bascule' });
  const dessine = (): void => {
    zone.replaceChildren(
      ...b.libelles.map((l, i) =>
        bouton(
          l,
          () => {
            b.valeur = i;
            b.change(i);
            dessine();
          },
          i === b.valeur ? 'btn actif' : 'btn',
        ),
      ),
    );
  };
  dessine();
  return zone;
}

export function ecranChoixHeros(o: OptionsChoix): HTMLElement {
  let choisi = o.initial;
  const zoneFiche = el('div', {}, fiche(choisi, o.personnages));
  const grille = el('div', { class: 'grille-heros' });
  const cartes = LISTE_HEROS.map((h) => {
    const p = o.personnages.get(h.id);
    const carte = bouton(
      '',
      () => {
        choisi = h.id;
        for (const c of cartes) c.classList.toggle('choisi', c === carte);
        zoneFiche.replaceChildren(fiche(choisi, o.personnages));
      },
      h.id === choisi ? 'carte-heros choisi' : 'carte-heros',
    );
    const portrait = p?.poses.get('portrait');
    if (portrait) carte.style.backgroundImage = `url("${portrait.src}")`;
    carte.append(el('span', {}, p?.fiche.name ?? h.id.toUpperCase()));
    return carte;
  });
  grille.append(...cartes);
  return el(
    'div',
    { class: 'ecran' },
    grille,
    zoneFiche,
    o.bascules?.length ? el('div', { class: 'rangee bascules' }, ...o.bascules.map(bascule)) : null,
    el(
      'div',
      { class: 'rangee' },
      bouton(o.valider.libelle, () => o.valider.action(choisi), 'btn principal'),
    ),
    el('div', { class: 'coin-haut-gauche' }, boutonIcone('retour', '', o.retour, 'rond', 'Retour')),
  );
}
