/* Fiche ouverte d'un clic : celle d'un bâtiment de la carte, ou celle du héros (clic sur son portrait).
   Elle se met à jour en direct (PV, niveau) et se referme par sa croix, ou d'elle-même si le bâtiment
   tombe. */
import { herosDe } from '../simulation/etat';
import type { Etat, Siege } from '../simulation/types';
import { el } from './dom';
import { htmlFicheBatiment, htmlFicheHeros } from './fiche-contenu';
import { icone } from './icones';
import { palierEnAttente, talentChoisi } from './talents';

export type Sujet = { genre: 'batiment'; id: number } | { genre: 'heros' };

export interface OptionsFiche {
  siege: Siege;
  nom: (perso: string) => string;
  portrait: (perso: string) => string | null;
  /** Ouvre le panneau du quartier, sur cet emplacement (null : celui du QG, avec âges et recherches). */
  ouvreQuartier: (emplacement: number | null) => void;
  /** Le joueur prend ce talent (cartes de la fiche du héros). */
  choisitTalent: (palier: number, choix: number) => void;
}

export class Fiche {
  readonly element = el('div', { class: 'fiche' });
  private sujet: Sujet | null = null;

  constructor(private readonly o: OptionsFiche) {
    this.element.hidden = true;
    this.element.addEventListener('click', (e) => {
      const t = talentChoisi(e.target as HTMLElement);
      if (t) return o.choisitTalent(t.palier, t.choix);
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-fiche]');
      if (b?.dataset.fiche === 'fermer') this.ferme();
      if (b?.dataset.fiche === 'quartier') {
        this.ferme();
        const ou = Number(b.dataset.ou);
        o.ouvreQuartier(ou >= 0 ? ou : null);
      }
    });
  }

  /** Ouvre la fiche de ce sujet ; un second clic sur le même la referme. */
  bascule(sujet: Sujet): void {
    const meme =
      this.sujet?.genre === sujet.genre &&
      (sujet.genre === 'heros' || (this.sujet.genre === 'batiment' && this.sujet.id === sujet.id));
    if (meme) return this.ferme();
    this.sujet = sujet;
    this.element.hidden = false;
    delete this.element.dataset.h;
    this.element.scrollTop = 0;
  }

  ferme(): void {
    this.sujet = null;
    this.element.hidden = true;
  }

  private contenu(etat: Etat): string | null {
    const s = this.sujet;
    if (!s) return null;
    if (s.genre === 'heros') {
      const h = herosDe(etat, this.o.siege);
      return h ? htmlFicheHeros(etat, h, this.o.nom(h.perso), this.o.portrait(h.perso)) : null;
    }
    const b = etat.batiments.find((x) => x.id === s.id);
    return b ? htmlFicheBatiment(etat, b, this.o.siege, this.o.nom) : null;
  }

  /** À appeler à chaque image. */
  tour(etat: Etat): void {
    if (!this.sujet) return;
    const contenu = this.contenu(etat);
    if (contenu === null) return this.ferme();
    const h = herosDe(etat, this.o.siege);
    this.element.classList.toggle('avec-talents', this.sujet.genre === 'heros' && palierEnAttente(h) >= 0);
    const html = `<button class="rond fermer" data-fiche="fermer" title="Fermer">${icone('fermer')}</button>${contenu}`;
    if (this.element.dataset.h === html) return;
    const defile = this.element.scrollTop;
    this.element.dataset.h = html;
    this.element.innerHTML = html;
    this.element.scrollTop = defile;
  }
}
