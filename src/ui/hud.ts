/* Interface pendant la partie : ressources, héros, horloge, capacités, joystick, panneau du quartier,
   fiches (bâtiment, héros), talents et annonces. Rien ne recouvre les ressources ni la minicarte. */
import { HEROS, MONTEE } from '../donnees/reglages';
import { Controle } from '../jeu/controle';
import { largeurMinicarte, MARGE_MINICARTE } from '../rendu/minicarte';
import { capaciteDe } from '../simulation/capacites';
import { revenus } from '../simulation/economie';
import { herosDe, joueurDe } from '../simulation/etat';
import { xpPourNiveau } from '../simulation/progression';
import type { Annonce, Commande, Etat, Siege } from '../simulation/types';
import { court, RESSOURCES, NOMS_RESSOURCES } from './couts';
import { el } from './dom';
import { Fiche } from './fiche';
import { icone } from './icones';
import { Joystick } from './joystick';
import { actionQuartier, htmlQuartier, signatureQuartier, type Onglet } from './quartier';
import { htmlTalents, palierEnAttente, talentChoisi } from './talents';

export interface OptionsHud {
  siege: Siege;
  etat: () => Etat;
  envoie: (c: Commande) => void;
  pause: () => void;
  /** Emplacement libre du joueur sous ce point de l'écran, s'il y en a un. */
  emplacementSous: (x: number, y: number) => number | null;
  /** Bâtiment (son identifiant) sous ce point de l'écran, s'il y en a un de visible. */
  batimentSous: (x: number, y: number) => number | null;
  /** Point touché sur la minicarte : la vue y va (renvoie false hors de la minicarte). */
  regarde: (x: number, y: number) => boolean;
  /** La caméra regarde-t-elle ailleurs que le héros ? */
  vueLibre: () => boolean;
  /** Ramène la caméra sur le héros. */
  recentre: () => void;
  nom: (perso: string) => string;
  /** Prévient le rendu de l'emplacement mis en avant. */
  surChoix: (emplacement: number | null) => void;
  portrait: (perso: string) => string | null;
}

const DUREE_ANNONCE = 4;
/** Un appui court et presque immobile est un « toucher » (fiche d'un bâtiment). */
const TOUCHER = { duree: 0.35, distance: 12 };

const minutes = (t: number): string => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

function html(e: HTMLElement, contenu: string): void {
  if (e.dataset.h !== contenu) {
    e.dataset.h = contenu;
    e.innerHTML = contenu;
  }
}

export class Hud {
  readonly element = el('div', { class: 'hud' });
  private readonly ressources = el('div', { class: 'ressources' });
  private readonly herosCarte = el('div', { class: 'carte-joueur' });
  private readonly chrono = el('div', { class: 'chrono' });
  private readonly annonces = el('div', { class: 'annonces' });
  private readonly capacites = el('div', { class: 'capacites' });
  private readonly talents = el('div', { class: 'talents' });
  private readonly panneau = el('div', { class: 'panneau-quartier' });
  private readonly retour = el('div', { class: 'reapparition' });
  private readonly pauseBouton = el('button', { class: 'rond bouton-pause', title: 'Pause' });
  private readonly joystick = new Joystick();
  private readonly controle: Controle;
  private readonly fiche: Fiche;
  /** Appui en cours : où et quand il a commencé, et s'il déplace la vue sur la minicarte. */
  private appui: { x: number; y: number; t: number; minicarte: boolean } | null = null;
  private ouvert = false;
  /** Choix de talent affiché (ouvert en touchant le portrait quand un palier attend). */
  private talentOuvert = false;
  private onglet: Onglet = 'batiments';
  private choisi = 0;
  private messages: { texte: string; reste: number }[] = [];

  constructor(private readonly o: OptionsHud) {
    this.controle = new Controle(o.siege, {
      envoie: o.envoie,
      quartier: () => this.basculeQuartier(),
      pause: o.pause,
      recentre: o.recentre,
    });
    this.fiche = new Fiche({
      siege: o.siege,
      nom: o.nom,
      portrait: o.portrait,
      ouvreQuartier: (emplacement) => this.ouvreQuartier(emplacement),
    });
    this.pauseBouton.innerHTML = icone('pause');
    this.pauseBouton.addEventListener('click', () => o.pause());
    this.herosCarte.addEventListener('click', (e) => this.appuiHeros(e.target as HTMLElement));
    this.capacites.addEventListener('pointerdown', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-capa]');
      if (b) o.envoie({ type: 'capacite', siege: o.siege, numero: Number(b.dataset.capa) as 0 | 1 | 2 });
    });
    this.talents.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('[data-ferme-talent]')) this.talentOuvert = false;
      const t = talentChoisi(e.target as HTMLElement);
      if (t) o.envoie({ type: 'talent', siege: o.siege, ...t });
    });
    this.panneau.addEventListener('click', (e) => this.appuiQuartier(e.target as HTMLElement));
    this.element.append(
      this.zoneTactile(),
      this.ressources,
      this.herosCarte,
      this.chrono,
      this.annonces,
      this.pauseBouton,
      this.capacites,
      this.fiche.element,
      this.talents,
      this.retour,
      this.joystick.element,
      this.panneau,
    );
    this.panneau.hidden = true;
  }

  private zoneTactile(): HTMLElement {
    const zone = el('div', { class: 'zone-tactile' });
    zone.addEventListener('pointerdown', (e) => {
      const minicarte = this.o.regarde(e.clientX, e.clientY);
      this.appui = { x: e.clientX, y: e.clientY, t: performance.now(), minicarte };
      if (minicarte) return zone.setPointerCapture(e.pointerId);
      const emplacement = this.o.emplacementSous(e.clientX, e.clientY);
      if (emplacement !== null) return this.ouvreQuartier(emplacement);
      if (e.pointerType === 'mouse' || e.clientX < window.innerWidth * 0.6) {
        zone.setPointerCapture(e.pointerId);
        this.joystick.commence(e);
        this.controle.tactile = this.joystick.direction;
      }
    });
    zone.addEventListener('pointermove', (e) => {
      if (this.appui?.minicarte) return void this.o.regarde(e.clientX, e.clientY);
      this.joystick.bouge(e);
      if (this.joystick.actif) this.controle.tactile = this.joystick.direction;
    });
    const fin = (e: PointerEvent): void => {
      this.joystick.lache(e);
      if (!this.joystick.actif) this.controle.tactile = null;
      this.toucher(e);
    };
    zone.addEventListener('pointerup', fin);
    zone.addEventListener('pointercancel', fin);
    return zone;
  }

  /** Portrait : la vue revient sur le héros et sa fiche s'ouvre (ou se ferme). */
  private appuiHeros(cible: HTMLElement): void {
    if (cible.closest('[data-recentre]')) return this.o.recentre();
    if (!cible.closest('.portrait')) return;
    this.o.recentre();
    this.fermeQuartier();
    if (palierEnAttente(herosDe(this.o.etat(), this.o.siege)) >= 0) {
      this.talentOuvert = !this.talentOuvert;
      return this.fiche.ferme();
    }
    this.fiche.bascule({ genre: 'heros' });
  }

  /** Fin d'un appui : un toucher court sur un bâtiment ouvre sa fiche. */
  private toucher(e: PointerEvent): void {
    const a = this.appui;
    this.appui = null;
    if (!a || a.minicarte || e.type !== 'pointerup') return;
    const court = (performance.now() - a.t) / 1000 < TOUCHER.duree;
    if (!court || Math.hypot(e.clientX - a.x, e.clientY - a.y) > TOUCHER.distance) return;
    const id = this.o.batimentSous(e.clientX, e.clientY);
    if (id === null) return;
    this.fermeQuartier();
    this.fiche.bascule({ genre: 'batiment', id });
  }

  private basculeQuartier(): void {
    if (this.ouvert) this.fermeQuartier();
    else this.ouvreQuartier(null);
  }

  ouvreQuartier(emplacement: number | null): void {
    this.fiche.ferme();
    this.ouvert = true;
    this.panneau.hidden = false;
    if (emplacement !== null) {
      this.choisi = emplacement;
      this.onglet = 'batiments';
    }
    this.o.surChoix(this.onglet === 'batiments' ? this.choisi : null);
  }

  fermeQuartier(): void {
    this.ouvert = false;
    this.panneau.hidden = true;
    this.o.surChoix(null);
  }

  private appuiQuartier(cible: HTMLElement): void {
    const a = actionQuartier(cible, this.o.siege);
    if (a.fermer) return this.fermeQuartier();
    if (a.onglet) this.onglet = a.onglet;
    if (a.choisi !== undefined) this.choisi = a.choisi;
    if (a.commande) this.o.envoie(a.commande);
    this.o.surChoix(this.onglet === 'batiments' ? this.choisi : null);
  }

  annonce(liste: Annonce[]): void {
    for (const a of liste)
      if (a.pour === null || a.pour === this.o.siege)
        this.messages.push({ texte: a.texte, reste: DUREE_ANNONCE });
    this.messages = this.messages.slice(-3);
  }

  private majRessources(etat: Etat): void {
    const j = joueurDe(etat, this.o.siege);
    if (!j) return;
    const r = revenus(etat, j);
    html(
      this.ressources,
      RESSOURCES.map(
        (k) =>
          `<div class="ressource" title="${NOMS_RESSOURCES[k]}">${icone(k)}<b>${court(j.stock[k])}</b><small>+${r[k].toFixed(1).replace('.', ',')}/s</small></div>`,
      ).join(''),
    );
  }

  private majHeros(etat: Etat): void {
    const h = herosDe(etat, this.o.siege);
    if (!h) return html(this.herosCarte, '');
    const portrait = this.o.portrait(h.perso);
    const talent = palierEnAttente(h) >= 0 && !this.talentOuvert;
    const xp = h.niveau >= HEROS.niveauMax ? 1 : h.xp / xpPourNiveau(h.niveau);
    const objets = h.objets.map((id) => `<span class="objet" title="${id}">${icone(id)}</span>`).join('');
    html(
      this.herosCarte,
      `<div class="portrait${talent ? ' a-choisir' : ''}"${portrait ? ` style="background-image:url('${portrait}')"` : ''}><b>${h.niveau}</b>${talent ? `<span class="pastille-talent">${icone('etoile')}Talent</span>` : ''}</div>
      <div class="jauges"><i class="pv" style="width:${Math.round((h.pv / h.pvMax) * 100)}%"></i><i class="xp" style="width:${Math.round(xp * 100)}%"></i></div><div class="objets">${objets}</div>${this.o.vueLibre() ? `<button class="rond recentrer" data-recentre title="Revenir sur le héros">${icone('joueurs')}</button>` : ''}`,
    );
    html(this.retour, h.reapparition > 0 ? `<span>Retour dans ${Math.ceil(h.reapparition)} s</span>` : '');
  }

  private majChrono(etat: Etat): void {
    const j = joueurDe(etat, this.o.siege);
    const pointe = etat.temps >= MONTEE.heureDePointe;
    const pastilles = [
      pointe ? `<span class="pastille rouge">${icone('horloge')}Heure de pointe</span>` : '',
      j && j.bonusCamp > 0 ? `<span class="pastille">${icone('camp')}${Math.ceil(j.bonusCamp)} s</span>` : '',
      j && j.bonusBoss > 0
        ? `<span class="pastille or">${icone('boss')}${Math.ceil(j.bonusBoss)} s</span>`
        : '',
    ].join('');
    html(
      this.chrono,
      `<div class="temps">${icone('horloge')}<b>${minutes(etat.temps)}</b><span class="vague">${icone('caserne')}${Math.ceil(etat.vague)} s</span></div><div class="pastilles">${pastilles}</div>`,
    );
    html(this.annonces, this.messages.map((m) => `<div class="annonce">${m.texte}</div>`).join(''));
  }

  private majCapacites(etat: Etat): void {
    const h = herosDe(etat, this.o.siege);
    if (!h) return html(this.capacites, '');
    const boutons = [0, 1, 2].map((i) => {
      const c = capaciteDe(h, i);
      const verrou = i === 2 && h.niveau < HEROS.niveauUltime;
      const part = h.reapparition > 0 || verrou ? 1 : Math.min(1, h.recharges[i as 0] / c.recharge);
      const reste = h.recharges[i as 0] > 0 && !verrou ? `<em>${Math.ceil(h.recharges[i as 0])}</em>` : '';
      return `<button class="capa${i === 2 ? ' ultime' : ''}${verrou ? ' verrouille' : ''}" data-capa="${i}" title="${c.nom}">
          ${icone(verrou ? 'verrou' : c.icone)}<i class="voile" style="transform:scaleY(${part.toFixed(2)})"></i>${reste}${verrou ? `<em>${HEROS.niveauUltime}</em>` : ''}</button>`;
    });
    html(this.capacites, boutons.join(''));
    const palier = palierEnAttente(h);
    if (palier < 0) this.talentOuvert = false;
    html(this.talents, this.talentOuvert ? htmlTalents(palier) : '');
  }

  /** À appeler à chaque image. */
  tour(dt: number): void {
    const etat = this.o.etat();
    this.controle.tour(dt);
    if (this.controle.enMouvement && this.o.vueLibre()) this.o.recentre();
    this.fiche.tour(etat);
    for (const m of this.messages) m.reste -= dt;
    this.messages = this.messages.filter((m) => m.reste > 0);
    const l = largeurMinicarte(window.innerWidth, window.innerHeight);
    this.pauseBouton.style.right = `${l + MARGE_MINICARTE * 2}px`;
    this.majRessources(etat);
    this.majHeros(etat);
    this.majChrono(etat);
    this.majCapacites(etat);
    if (this.ouvert) {
      const contexte = { etat, siege: this.o.siege, onglet: this.onglet, choisi: this.choisi };
      const signature = signatureQuartier(contexte);
      if (this.panneau.dataset.h !== signature) {
        this.panneau.dataset.h = signature;
        // le contenu est refait quand les ressources changent : on garde la position de défilement
        const defile = [
          ...this.panneau.querySelectorAll<HTMLElement>('.contenu, .detail, .liste-batiments, .liste-paires'),
        ].map((e) => e.scrollTop);
        this.panneau.innerHTML = htmlQuartier(contexte);
        this.panneau
          .querySelectorAll<HTMLElement>('.contenu, .detail, .liste-batiments, .liste-paires')
          .forEach((e, i) => (e.scrollTop = defile[i] ?? 0));
      }
    }
  }

  detache(): void {
    this.controle.detache();
  }
}
