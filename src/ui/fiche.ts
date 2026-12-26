/* Fiche ouverte d'un toucher : construire sur l'emplacement libre touché, gérer le bâtiment touché
   (l'améliorer ; âge au QG, recherches au laboratoire), ou le héros (portrait). Elle se met à jour en
   direct et se referme par sa croix, par un toucher sur la carte à côté, ou d'elle-même si le bâtiment tombe. */
import { herosDe } from '../simulation/etat';
import { batimentSur } from '../simulation/etat';
import { heroALaBase } from '../simulation/economie';
import type { Commande, Etat, Siege } from '../simulation/types';
import { el } from './dom';
import { htmlFicheBatiment, htmlFicheHeros } from './fiche-contenu';
import { icone } from './icones';
import { choisitOngletQg } from './onglets-qg';
import { actionQuartier, htmlConstruction } from './quartier';
import { palierEnAttente, talentChoisi } from './talents';

/** Délai pendant lequel un clic sur une fiche qui vient de s'ouvrir est ignoré (ms). */
const CLIC_FANTOME_MS = 350;

export type Sujet =
  { genre: 'batiment'; id: number } | { genre: 'heros' } | { genre: 'emplacement'; ou: number };

export interface OptionsFiche {
  siege: Siege;
  portrait: (perso: string) => string | null;
  envoie: (c: Commande) => void;
  /** Prévient de ce qui est mis en avant (fiche ouverte) ; null quand elle se ferme. */
  surChoix: (sujet: Sujet | null) => void;
  /** Le joueur prend ce talent (cartes de la fiche du héros). */
  choisitTalent: (palier: number, choix: number) => void;
}

export class Fiche {
  readonly element = el('div', { class: 'fiche' });
  private sujet: Sujet | null = null;
  /** Instant d'ouverture (pour ignorer le clic fantôme du toucher qui l'a ouverte). */
  private ouverte = 0;

  constructor(private readonly o: OptionsFiche) {
    this.element.hidden = true;
    this.element.addEventListener('click', (e) => {
      // le « clic » qui suit le toucher qui a ouvert la fiche tombe dessus : on l'ignore
      if (performance.now() - this.ouverte < CLIC_FANTOME_MS) return;
      if (choisitOngletQg(e.target as HTMLElement)) return;
      const t = talentChoisi(e.target as HTMLElement);
      if (t) return o.choisitTalent(t.palier, t.choix);
      const commande = actionQuartier(e.target as HTMLElement, o.siege);
      if (commande) return o.envoie(commande);
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-fiche]');
      if (b?.dataset.fiche === 'fermer') this.ferme();
    });
  }

  /** Ouvre la fiche de ce sujet ; un second clic sur le même la referme. */
  bascule(sujet: Sujet): void {
    if (JSON.stringify(this.sujet) === JSON.stringify(sujet)) return this.ferme();
    if (this.sujet?.genre !== sujet.genre || this.element.hidden) this.ouverte = performance.now();
    this.sujet = sujet;
    this.o.surChoix(sujet);
    this.element.hidden = false;
    delete this.element.dataset.h;
    this.element.scrollTop = 0;
  }

  ferme(): void {
    this.sujet = null;
    this.o.surChoix(null);
    this.element.hidden = true;
  }

  private contenu(etat: Etat): string | null {
    const s = this.sujet;
    if (!s) return null;
    if (s.genre === 'emplacement') {
      // une fois construit, la fiche devient celle du nouveau bâtiment
      const bati = batimentSur(etat, this.o.siege, s.ou);
      if (bati) {
        this.sujet = { genre: 'batiment', id: bati.id };
        this.o.surChoix(this.sujet);
      }
      return bati ? this.contenu(etat) : htmlConstruction(etat, this.o.siege, s.ou);
    }
    if (s.genre === 'heros') {
      const h = herosDe(etat, this.o.siege);
      return h ? htmlFicheHeros(etat, h, this.o.portrait(h.perso)) : null;
    }
    const b = etat.batiments.find((x) => x.id === s.id);
    return b ? htmlFicheBatiment(etat, b, this.o.siege) : null;
  }

  /** Rien ne se bâtit à distance : la fiche le rappelle quand le héros est loin de sa base. */
  private loin(etat: Etat): boolean {
    const s = this.sujet;
    if (!s || s.genre === 'heros' || heroALaBase(etat, this.o.siege)) return false;
    return s.genre === 'emplacement' || etat.batiments.some((b) => b.id === s.id && b.siege === this.o.siege);
  }

  /** À appeler à chaque image. */
  tour(etat: Etat): void {
    if (!this.sujet) return;
    const contenu = this.contenu(etat);
    if (contenu === null) return this.ferme();
    const h = herosDe(etat, this.o.siege);
    this.element.classList.toggle('avec-talents', this.sujet?.genre === 'heros' && palierEnAttente(h) >= 0);
    this.element.classList.toggle('large', this.sujet?.genre !== 'heros');
    const loin = this.loin(etat);
    this.element.classList.toggle('loin', loin);
    const rappel = loin
      ? `<p class="rappel">${icone('qg')}Ramène ton héros à la base pour bâtir et améliorer.</p>`
      : '';
    const html = `<button class="rond fermer" data-fiche="fermer" title="Fermer">${icone('fermer')}</button>${rappel}${contenu}`;
    if (this.element.dataset.h === html) return;
    const defile = this.element.scrollTop;
    this.element.dataset.h = html;
    remplaceEnDouceur(this.element, html);
    this.element.scrollTop = defile;
  }
}

/**
 * Remplace le contenu bloc par bloc : un bloc dont le HTML n'a pas changé garde ses éléments, donc ses
 * animations (les cartes de talent ne rejouent pas leur entrée à chaque changement de PV).
 */
function remplaceEnDouceur(parent: HTMLElement, html: string): void {
  const modele = document.createElement('template');
  modele.innerHTML = html;
  const nouveaux = [...modele.content.childNodes];
  const anciens = [...parent.childNodes];
  nouveaux.forEach((n, i) => {
    const a = anciens[i];
    if (!a) return parent.appendChild(n);
    const pareil =
      a instanceof Element && n instanceof Element
        ? a.outerHTML === n.outerHTML
        : a.textContent === n.textContent;
    if (!pareil) parent.replaceChild(n, a);
  });
  for (const a of anciens.slice(nouveaux.length)) a.remove();
}
