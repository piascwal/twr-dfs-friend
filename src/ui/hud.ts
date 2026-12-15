/* Interface pendant la partie : ressources, héros, horloge, capacités, joystick, fiches (construire sur
   un emplacement, gérer un bâtiment, héros et talents) et annonces. Rien ne recouvre les ressources ni la minicarte. */
import { HEROS, MONTEE, PROGRESSION } from '../donnees/reglages';
import { Controle } from '../jeu/controle';
import { largeurMinicarte, MARGE_MINICARTE } from '../rendu/minicarte';
import { capaciteDe } from '../simulation/capacites';
import { revenus } from '../simulation/economie';
import { herosDe, joueurDe } from '../simulation/etat';
import { xpPourNiveau } from '../simulation/progression';
import type { Annonce, Commande, Etat, Heros, Siege } from '../simulation/types';
import { court, RESSOURCES, NOMS_RESSOURCES } from './couts';
import { el } from './dom';
import { Fiche, type Sujet } from './fiche';
import { iconeObjet } from './boutique';
import { icone } from './icones';
import { Joystick } from './joystick';
import { palierEnAttente } from './talents';

export interface OptionsHud {
  siege: Siege;
  etat: () => Etat;
  envoie: (c: Commande) => void;
  pause: () => void;
  /** Ce qui est sous ce point de l'écran : emplacement libre du joueur ou bâtiment visible. */
  cibleSous: (x: number, y: number) => Cible | null;
  /** Point touché sur la minicarte : la vue y va (renvoie false hors de la minicarte). */
  regarde: (x: number, y: number) => boolean;
  /** La caméra regarde-t-elle ailleurs que le héros ? */
  vueLibre: () => boolean;
  /** Ramène la caméra sur le héros. */
  recentre: () => void;
  nom: (perso: string) => string;
  /** Prévient de ce qui est mis en avant (fiche ouverte) ; null quand elle se ferme. */
  surChoix: (sujet: Sujet | null) => void;
  portrait: (perso: string) => string | null;
  /** Capacité tenue (bouton appuyé ou touche enfoncée) : sa zone s'affiche ; elle part quand on lâche. */
  apercu: (numero: 0 | 1 | 2 | null) => void;
}

const DUREE_ANNONCE = 4;
/** Pixels : un doigt qui a glissé plus loin en lâchant une capacité l'annule. */
const GLISSE_ANNULE = 90;
/** Ce qu'un toucher vise sur la carte. */
export type Cible =
  { genre: 'emplacement'; ou: number } | { genre: 'batiment'; id: number } | { genre: 'ennemi'; id: number };

/** Un appui court et presque immobile est un « toucher » (fiche d'un bâtiment). */
const TOUCHER = { duree: 0.35, distance: 12 };

const minutes = (t: number): string => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

function html(e: HTMLElement, contenu: string): void {
  if (e.dataset.h !== contenu) {
    e.dataset.h = contenu;
    e.innerHTML = contenu;
  }
}

/** Bouton de retour au QG : allumé pendant que le héros rentre à pied (un appui de plus l'arrête). */
function boutonRetour(h: Heros): string {
  if (h.reapparition > 0) return '';
  return `<button class="rond bouton-retour${h.rentre ? ' actif' : ''}" data-retour title="Retour au QG">${icone('qg')}</button>`;
}

export class Hud {
  readonly element = el('div', { class: 'hud' });
  private readonly ressources = el('div', { class: 'ressources' });
  private readonly herosCarte = el('div', { class: 'carte-joueur' });
  private readonly chrono = el('div', { class: 'chrono' });
  private readonly annonces = el('div', { class: 'annonces' });
  private readonly capacites = el('div', { class: 'capacites' });
  private readonly retour = el('div', { class: 'reapparition' });
  private readonly pauseBouton = el('button', { class: 'rond bouton-pause', title: 'Pause' });
  private readonly joystick = new Joystick();
  private readonly controle: Controle;
  private readonly fiche: Fiche;
  /** Appui en cours : où et quand il a commencé, et s'il déplace la vue sur la minicarte. */
  private appui: { x: number; y: number; t: number; minicarte: boolean; cible?: Cible | null } | null = null;
  private messages: { texte: string; reste: number }[] = [];

  constructor(private readonly o: OptionsHud) {
    this.controle = new Controle(o.siege, {
      envoie: o.envoie,
      quartier: () => this.ficheQg(),
      pause: () => this.pause(),
      recentre: o.recentre,
      apercu: o.apercu,
    });
    this.fiche = new Fiche({
      siege: o.siege,
      nom: o.nom,
      portrait: o.portrait,
      envoie: o.envoie,
      surChoix: o.surChoix,
      choisitTalent: (palier, choix) => o.envoie({ type: 'talent', siege: o.siege, palier, choix }),
    });
    this.pauseBouton.innerHTML = icone('pause');
    this.pauseBouton.addEventListener('click', () => this.pause());
    this.herosCarte.addEventListener('click', (e) => this.appuiHeros(e.target as HTMLElement));
    this.boutonsCapacites();
    this.element.append(
      this.zoneTactile(),
      this.ressources,
      this.herosCarte,
      this.chrono,
      this.annonces,
      this.pauseBouton,
      this.capacites,
      this.fiche.element,
      this.retour,
      this.joystick.element,
    );
  }

  /** Bouton de capacité : appuyé, on voit sa zone ; lâché, elle part (sauf si le doigt a glissé loin). */
  private boutonsCapacites(): void {
    let tenue: { numero: 0 | 1 | 2; x: number; y: number } | null = null;
    this.capacites.addEventListener('pointerdown', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-capa]');
      if (!b) return;
      tenue = { numero: Number(b.dataset.capa) as 0 | 1 | 2, x: e.clientX, y: e.clientY };
      this.capacites.setPointerCapture(e.pointerId);
      this.o.apercu(tenue.numero);
    });
    const lache = (e: PointerEvent, annule: boolean): void => {
      if (!tenue) return;
      const loin = Math.hypot(e.clientX - tenue.x, e.clientY - tenue.y) > GLISSE_ANNULE;
      if (!annule && !loin) this.o.envoie({ type: 'capacite', siege: this.o.siege, numero: tenue.numero });
      tenue = null;
      this.o.apercu(null);
    };
    this.capacites.addEventListener('pointerup', (e) => lache(e, false));
    this.capacites.addEventListener('pointercancel', (e) => lache(e, true));
  }

  private zoneTactile(): HTMLElement {
    const zone = el('div', { class: 'zone-tactile' });
    zone.addEventListener('pointerdown', (e) => {
      const minicarte = this.o.regarde(e.clientX, e.clientY);
      this.appui = { x: e.clientX, y: e.clientY, t: performance.now(), minicarte };
      if (minicarte) return zone.setPointerCapture(e.pointerId);
      const cible = this.o.cibleSous(e.clientX, e.clientY);
      this.appui.cible = cible;
      if (cible?.genre === 'emplacement') return this.fiche.bascule(cible);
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

  /** Pause : la fiche ouverte se referme d'abord (sinon son « + » resterait en avant sous les menus). */
  private pause(): void {
    this.fiche.ferme();
    this.o.pause();
  }

  /** Portrait : la vue revient sur le héros et sa fiche s'ouvre (ou se ferme). */
  private appuiHeros(cible: HTMLElement): void {
    if (cible.closest('[data-recentre]')) return this.o.recentre();
    if (cible.closest('[data-retour]')) {
      this.o.recentre();
      return this.o.envoie({ type: 'retour', siege: this.o.siege });
    }
    if (!cible.closest('.portrait')) return;
    this.o.recentre();
    this.fiche.bascule({ genre: 'heros' });
  }

  /** Fin d'un appui : un toucher court sur un bâtiment ouvre sa fiche, à côté il la referme. */
  private toucher(e: PointerEvent): void {
    const a = this.appui;
    this.appui = null;
    if (!a || a.minicarte || e.type !== 'pointerup') return;
    const court = (performance.now() - a.t) / 1000 < TOUCHER.duree;
    if (!court || Math.hypot(e.clientX - a.x, e.clientY - a.y) > TOUCHER.distance) return;
    if (a.cible?.genre === 'batiment') this.fiche.bascule(a.cible);
    if (a.cible?.genre === 'ennemi') this.designe(a.cible.id);
    // toucher la carte à côté referme la fiche ouverte
    if (!a.cible && !this.fiche.element.hidden) this.fiche.ferme();
  }

  /** Toucher un ennemi le désigne au héros ; le toucher de nouveau l'oublie. */
  private designe(id: number): void {
    const h = this.o.etat().heros.find((x) => x.siege === this.o.siege);
    this.o.envoie({ type: 'cible', siege: this.o.siege, id: h?.cible === id ? null : id });
  }

  /** Touche du quartier : la fiche du QG (âge du quartier). */
  private ficheQg(): void {
    const qg = this.o.etat().batiments.find((b) => b.siege === this.o.siege && b.type === 'qg');
    if (qg) this.fiche.bascule({ genre: 'batiment', id: qg.id });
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
    const j = joueurDe(etat, this.o.siege);
    const points = j?.points ?? 0;
    const talent = palierEnAttente(h) >= 0 || points > 0;
    const xp = !j || j.niveau >= PROGRESSION.niveauMax ? 1 : j.xp / xpPourNiveau(j.niveau);
    const objets = h.objets
      .map((id) => `<span class="objet" title="${id}">${iconeObjet(id)}</span>`)
      .join('');
    html(
      this.herosCarte,
      `<div class="portrait${talent ? ' a-choisir' : ''}"${portrait ? ` style="background-image:url('${portrait}')"` : ''}>${talent ? `<span class="pastille-talent" title="Point ou talent à choisir">${points > 0 ? `<b>${points}</b>` : icone('etoile')}</span>` : ''}</div>
      <div class="jauges"><span class="niveau-heros">Niv. ${h.niveau}</span><i class="pv" style="width:${Math.round((h.pv / h.pvMax) * 100)}%"></i><i class="xp" style="width:${Math.round(xp * 100)}%"></i></div><div class="objets">${objets}</div>${boutonRetour(h)}${this.o.vueLibre() ? `<button class="rond recentrer" data-recentre title="Revenir sur le héros">${icone('joueurs')}</button>` : ''}`,
    );
    html(this.retour, h.reapparition > 0 ? `<span>Retour dans ${Math.ceil(h.reapparition)} s</span>` : '');
  }

  private majChrono(etat: Etat): void {
    const j = joueurDe(etat, this.o.siege);
    const pointe = etat.temps >= MONTEE.heureDePointe;
    const titre = etat.temps >= MONTEE.finale ? 'Finale' : 'Heure de pointe';
    const pastilles = [
      pointe ? `<span class="pastille rouge">${icone('horloge')}${titre}</span>` : '',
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
  }

  detache(): void {
    this.controle.detache();
  }
}
