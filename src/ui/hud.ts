/* Interface pendant la partie, centrée sur le héros : son panneau en bas, ses capacités, la minicarte, et
   en haut les ressources et les équipes. Le monde reste cliquable partout ailleurs. */
import { Controle, type Numero } from '../jeu/controle';
import { lettreDe, type Action } from '../jeu/commandes';
import { Ordres } from '../jeu/ordres';
import type { Cible } from '../jeu/visee';
import { heroALaBase } from '../simulation/economie';
import { herosDe, joueurDe, qgDe } from '../simulation/etat';
import type { Annonce, Commande, Etat, Heros, Siege, Vec } from '../simulation/types';
import { boutonIcone, el } from './dom';
import { Exploits } from './exploits';
import { Fiche, type Sujet } from './fiche';
import { BoutonsCapacites } from './hud-capacites';
import { html, PanneauHeros } from './hud-heros';
import { Infos } from './hud-infos';
import { icone } from './icones';

export interface OptionsHud {
  siege: Siege;
  etat: () => Etat;
  envoie: (c: Commande) => void;
  pause: () => void;
  /** Ce qui est sous ce point de l'écran, et le sol dessous. */
  vise: (x: number, y: number) => Cible;
  sol: (x: number, y: number) => Vec;
  /** Marque au sol l'ordre qu'on vient de donner. */
  marque: (p: Vec, ennemi: boolean) => void;
  minicarte: HTMLCanvasElement;
  /** Point du monde sous ce point de la minicarte (0 à 1). */
  depuisMinicarte: (u: number, v: number) => Vec;
  /** La caméra regarde là (null : elle suit le héros). */
  regarde: (p: Vec | null) => void;
  /** Déplace la vue (pixels), la rapproche ou l'éloigne autour d'un point de l'écran. */
  glisse: (dx: number, dy: number) => void;
  zoome: (facteur: number, ancre: Vec) => void;
  /** Un ordre est donné : une vue libre reste en place jusqu'à ce que le héros y arrive. */
  attendHeros: () => void;
  vueLibre: () => boolean;
  surChoix: (sujet: Sujet | null) => void;
  portrait: (perso: string) => string | null;
  apercu: (numero: Numero | null) => void;
}

export class Hud {
  readonly element = el('div', { class: 'hud' });
  private readonly infos: Infos;
  private readonly panneau: PanneauHeros;
  private readonly capacites: BoutonsCapacites;
  private readonly exploits = new Exploits();
  private readonly ordres: Ordres;
  private readonly controle: Controle;
  private readonly fiche: Fiche;
  private readonly base = el('button', { class: 'action base', title: 'Rentrer à la base' });
  private readonly oeil: HTMLButtonElement;

  constructor(private readonly o: OptionsHud) {
    const lance = (numero: Numero): void => o.envoie({ type: 'capacite', siege: o.siege, numero });
    this.infos = new Infos(o.siege, o.portrait);
    this.capacites = new BoutonsCapacites(lance, o.apercu);
    this.panneau = new PanneauHeros({
      portrait: o.portrait,
      ouvreFiche: () => this.ouvreHeros(),
      placePoint: (voie) => o.envoie({ type: 'point', siege: o.siege, voie }),
    });
    this.fiche = new Fiche({
      siege: o.siege,
      portrait: o.portrait,
      envoie: o.envoie,
      surChoix: o.surChoix,
      choisitTalent: (palier, choix) => o.envoie({ type: 'talent', siege: o.siege, palier, choix }),
    });
    this.controle = new Controle({ capacite: lance, apercu: o.apercu, action: (a) => this.agit(a) });
    this.ordres = new Ordres({
      vise: o.vise,
      sol: o.sol,
      glisse: o.glisse,
      zoome: o.zoome,
      va: (p, nouveau) => this.va(p, nouveau),
      attaque: (id, pos) => this.attaque(id, pos),
      choisit: (c) => (c ? this.fiche.bascule(c) : this.fiche.ferme()),
    });
    this.base.addEventListener('click', () => this.agit('retour'));
    this.oeil = boutonIcone('oeil', '', () => o.regarde(null), 'action oeil', 'Revenir sur le héros');
    const pause = boutonIcone('pause', '', () => this.pause(), 'action pause', 'Pause');
    this.element.append(
      this.ordres.element,
      this.infos.ressources,
      this.infos.centre,
      this.infos.annonces,
      this.exploits.element,
      this.cadreMinicarte(),
      pause,
      this.oeil,
      el('div', { class: 'socle' }, this.base, this.panneau.element, this.capacites.element),
      this.fiche.element,
    );
  }

  /** La minicarte : cliquer regarde, clic droit y envoie le héros. */
  private cadreMinicarte(): HTMLElement {
    const m = this.o.minicarte;
    const point = (e: PointerEvent): Vec => {
      const r = m.getBoundingClientRect();
      return this.o.depuisMinicarte((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    };
    m.addEventListener('pointerdown', (e) => {
      if (e.button === 2) return this.va(point(e), true);
      m.setPointerCapture(e.pointerId);
      this.o.regarde(point(e));
    });
    m.addEventListener('pointermove', (e) => {
      if (m.hasPointerCapture(e.pointerId)) this.o.regarde(point(e));
    });
    return el('div', { class: 'minicarte' }, m);
  }

  private va(p: Vec, nouveau: boolean): void {
    this.o.attendHeros();
    this.o.envoie({ type: 'va', siege: this.o.siege, x: p.x, y: p.y });
    if (nouveau) this.o.marque(p, false);
  }

  private attaque(id: number, pos: Vec): void {
    this.o.attendHeros();
    this.o.envoie({ type: 'cible', siege: this.o.siege, id });
    this.o.marque(pos, true);
  }

  private agit(a: Action): void {
    const siege = this.o.siege;
    switch (a) {
      case 'pause':
        // Échap ferme d'abord la fiche ouverte
        return !this.fiche.element.hidden ? this.fiche.ferme() : this.pause();
      case 'recentre':
        return this.o.regarde(null);
      case 'arrete':
        return this.o.envoie({ type: 'arrete', siege });
      case 'retour':
        this.o.regarde(null);
        return this.o.envoie({ type: 'retour', siege });
      case 'heros':
        return this.ouvreHeros();
      case 'citadelle': {
        const qg = qgDe(this.o.etat(), siege);
        if (qg) this.fiche.bascule({ genre: 'batiment', id: qg.id });
      }
    }
  }

  private pause(): void {
    this.fiche.ferme();
    this.o.pause();
  }

  private ouvreHeros(): void {
    this.fiche.bascule({ genre: 'heros' });
  }

  annonce(liste: readonly Annonce[]): void {
    this.infos.annonce(liste);
  }

  /** Bouton Base : allumé pendant le retour, doré quand le héros y est et peut bâtir. */
  private majBase(etat: Etat, h: Heros): void {
    const ici = heroALaBase(etat, this.o.siege);
    this.base.classList.toggle('actif', h.rentre);
    this.base.classList.toggle('ici', ici);
    html(
      this.base,
      `${icone('qg')}<span>${ici ? 'À la base' : 'Base'}</span><kbd>${lettreDe('retour')}</kbd>`,
    );
  }

  /** À appeler à chaque image. */
  tour(dt: number): void {
    const etat = this.o.etat();
    this.ordres.tour(dt);
    this.fiche.tour(etat);
    this.infos.tour(etat, dt);
    this.oeil.hidden = !this.o.vueLibre();
    const h = herosDe(etat, this.o.siege);
    const j = joueurDe(etat, this.o.siege);
    this.element.classList.toggle('mort', !!h && h.reapparition > 0);
    if (!h || !j) return;
    this.majBase(etat, h);
    this.panneau.tour(etat, h, j);
    this.capacites.tour(etat, h);
    this.exploits.tour(h, j, dt);
  }

  detache(): void {
    this.controle.detache();
  }
}
