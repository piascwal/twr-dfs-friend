/* Choix du héros : la galerie des portraits à gauche, le héros en 3D au centre, et à droite ce qu'il sait
   faire. */
import { FAMILLES, LISTE_HEROS, herosParId } from '../donnees/heros';
import { nomHeros } from '../donnees/noms';
import { bouton, boutonIcone, el } from './dom';
import { icone } from './icones';
import { iconeCapacite } from './icones-capacites';
import { texteCapacite } from './texte-capacite';

export interface Bascule {
  libelles: readonly string[];
  valeur: number;
  change: (i: number) => void;
}

export interface OptionsChoix {
  portrait: (id: string) => string | null;
  initial: string;
  /** Le héros regardé change : la vitrine le montre. */
  montre: (id: string) => void;
  /** Bascules facultatives (ex. 1 contre 1 / 4 joueurs, difficulté). */
  bascules?: Bascule[];
  valider: { libelle: string; action: (heros: string) => void };
  retour: () => void;
}

export interface EcranChoix {
  element: HTMLElement;
  /** Un portrait vient d'être tiré : la galerie le reprend. */
  rafraichit: (id: string) => void;
}

/** Jauges de la famille : valeur de 0 à 1 de chaque trait. */
function traits(id: string): string {
  const f = FAMILLES[herosParId(id).famille];
  const jauge = (nom: string, v: number): string =>
    `<div class="trait"><span>${nom}</span><u><i style="width:${Math.round(v * 100)}%"></i></u></div>`;
  return (
    jauge('Résistance', f.pv / 1.35) +
    jauge('Dégâts', f.degats / f.cadence / 1.75) +
    jauge('Portée', Math.min(1, 0.12 + f.portee / 10))
  );
}

function fiche(id: string): string {
  const def = herosParId(id);
  const capa = [...def.capacites, def.ultime]
    .map(
      (
        c,
        i,
      ) => `<li class="${i === 2 ? 'ultime' : ''}"><span class="dessin">${iconeCapacite(id, i, c.icone)}</span>
        <div><b>${c.nom}</b><small>${texteCapacite(c, 1)}</small></div></li>`,
    )
    .join('');
  return `<h2>${nomHeros(id)}</h2><p class="titre-heros">${def.style}</p>
    <p class="famille ${def.famille}">${icone(def.famille === 'melee' ? 'degats' : def.famille === 'distance' ? 'portee' : 'soin')}${FAMILLES[def.famille].nom}</p>
    <div class="traits">${traits(id)}</div><ul class="kit">${capa}</ul>`;
}

export function bascule(b: Bascule): HTMLElement {
  const zone = el('div', { class: 'bascule' });
  const boutons = b.libelles.map((l, i) =>
    bouton(
      l,
      () => {
        b.valeur = i;
        b.change(i);
        boutons.forEach((x, k) => x.classList.toggle('actif', k === i));
      },
      i === b.valeur ? 'actif' : '',
    ),
  );
  zone.append(...boutons);
  return zone;
}

export function ecranChoixHeros(o: OptionsChoix): EcranChoix {
  let choisi = o.initial;
  const detail = el('div', { class: 'detail-heros' });
  const cartes = new Map<string, HTMLElement>();
  const rafraichit = (id: string): void => {
    const image = o.portrait(id);
    const carte = cartes.get(id);
    if (image && carte) carte.style.backgroundImage = `url("${image}")`;
  };
  const choisit = (id: string): void => {
    choisi = id;
    for (const [k, c] of cartes) c.classList.toggle('choisi', k === id);
    detail.innerHTML = fiche(id);
    o.montre(id);
  };
  for (const { id } of LISTE_HEROS) {
    const carte = bouton('', () => choisit(id), 'carte-heros', nomHeros(id));
    carte.append(el('span', {}, nomHeros(id)));
    cartes.set(id, carte);
    rafraichit(id);
  }
  choisit(choisi);
  const pied = el(
    'div',
    { class: 'pied-choix' },
    ...(o.bascules ?? []).map(bascule),
    bouton(o.valider.libelle, () => o.valider.action(choisi), 'btn principal grand'),
  );
  const galerie = el('div', { class: 'galerie' }, ...cartes.values());
  const retour = boutonIcone('retour', '', o.retour, 'action retour', 'Retour');
  return { element: el('div', { class: 'ecran choix' }, retour, galerie, detail, pied), rafraichit };
}
