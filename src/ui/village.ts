/* Panneau de construction : plan du QG avec ses 8 emplacements, puis choix du bâtiment ou amélioration. */
import { BATIMENTS, CONSTRUCTIBLES, coutAmelioration } from '../donnees/batiments';
import { NB_EMPLACEMENTS } from '../donnees/reglages';
import { peutPayer, RESSOURCES } from '../simulation/economie';
import { batimentSur, joueurDe } from '../simulation/etat';
import type { Commande, Etat, Siege, Stock } from '../simulation/types';
import { bouton, el } from './dom';

export const ICONES_RESSOURCES = { pizza: '🍕', matos: '🛹', thune: '💶' } as const;

export const texteCout = (cout: Stock): string =>
  RESSOURCES.filter((r) => cout[r] > 0)
    .map((r) => `${ICONES_RESSOURCES[r]}${Math.round(cout[r])}`)
    .join(' ');

export interface ContexteVillage {
  etat: Etat;
  siege: Siege;
  envoie: (c: Commande) => void;
  /** Emplacement ouvert : null pour le plan, -1 pour le QG. */
  choisi: number | null;
  choisit: (emplacement: number | null) => void;
  ferme: () => void;
}

function plan(c: ContexteVillage): HTMLElement {
  const zone = el('div', { class: 'plan' });
  const qg = bouton(BATIMENTS.qg.icone, () => c.choisit(-1), '');
  qg.style.left = '50%';
  qg.style.top = '50%';
  zone.append(qg);
  for (let i = 0; i < NB_EMPLACEMENTS; i++) {
    const b = batimentSur(c.etat, c.siege, i);
    const angle = ((i + 0.5) / NB_EMPLACEMENTS) * Math.PI * 2;
    const btn = bouton(b ? BATIMENTS[b.type].icone : '+', () => c.choisit(i), b ? '' : 'libre');
    btn.style.left = `${50 + Math.cos(angle) * 38}%`;
    btn.style.top = `${50 + Math.sin(angle) * 38}%`;
    zone.append(btn);
  }
  return zone;
}

function choixConstruction(c: ContexteVillage, emplacement: number): HTMLElement[] {
  const stock = joueurDe(c.etat, c.siege)?.stock;
  return CONSTRUCTIBLES.map((type) => {
    const def = BATIMENTS[type];
    const b = el(
      'button',
      { class: 'choix-batiment', disabled: !stock || !peutPayer(stock, def.cout) },
      el('span', {}, `${def.icone} ${def.nom}`),
      el('small', {}, texteCout(def.cout)),
    );
    b.addEventListener('click', () => {
      c.envoie({ type: 'construit', siege: c.siege, emplacement, batiment: type });
      c.choisit(null);
    });
    return b;
  });
}

function choixAmelioration(c: ContexteVillage, emplacement: number): HTMLElement[] {
  const b = batimentSur(c.etat, c.siege, emplacement);
  const stock = joueurDe(c.etat, c.siege)?.stock;
  if (!b) return [];
  const def = BATIMENTS[b.type];
  if (b.niveau >= def.niveauMax) return [el('div', {}, '★'.repeat(b.niveau))];
  const cout = coutAmelioration(b.type, b.niveau);
  const btn = el(
    'button',
    { class: 'choix-batiment', disabled: !stock || !peutPayer(stock, cout) },
    el('span', {}, `⬆️ ${'★'.repeat(b.niveau + 1)}`),
    el('small', {}, texteCout(cout)),
  );
  btn.addEventListener('click', () => c.envoie({ type: 'ameliore', siege: c.siege, emplacement }));
  return [btn];
}

/** Construit le contenu du panneau pour l'état courant (appelé régulièrement pour suivre le stock). */
export function panneauVillage(c: ContexteVillage): HTMLElement {
  const fermer = bouton('✕', c.ferme, 'rond', 'Fermer');
  fermer.style.width = fermer.style.height = '44px';
  if (c.choisi === null) return el('div', { class: 'panneau village' }, el('h3', {}, '🏗️', fermer), plan(c));
  const b = batimentSur(c.etat, c.siege, c.choisi);
  const titre = b ? `${BATIMENTS[b.type].icone} ${BATIMENTS[b.type].nom}` : '➕';
  const retour = bouton('←', () => c.choisit(null), 'rond', 'Retour');
  retour.style.width = retour.style.height = '44px';
  const contenu = b ? choixAmelioration(c, c.choisi) : choixConstruction(c, c.choisi);
  return el('div', { class: 'panneau village' }, el('h3', {}, retour, titre, fermer), ...contenu);
}
