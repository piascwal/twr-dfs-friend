/* Interface pendant la partie : ressources, boutons, capacités, joystick et panneau de construction. */
import { herosParId } from '../donnees/heros';
import { Controle } from '../jeu/controle';
import { RESSOURCES } from '../simulation/economie';
import { herosDe, joueurDe } from '../simulation/etat';
import type { Commande, Etat, Siege } from '../simulation/types';
import { bouton, el } from './dom';
import { Joystick } from './joystick';
import { ICONES_RESSOURCES, panneauVillage } from './village';

export interface OptionsHud {
  siege: Siege;
  etat: () => Etat;
  envoie: (c: Commande) => void;
  pause: () => void;
  /** Emplacement du joueur sous ce point de l'écran, s'il y en a un. */
  emplacementSous: (x: number, y: number) => number | null;
  /** Prévient le rendu de l'emplacement mis en avant. */
  surChoix: (emplacement: number | null) => void;
}

export class Hud {
  readonly element = el('div', { class: 'hud' });
  private readonly ressources = el('div', { class: 'ressources' });
  private readonly posture = bouton('⚔️', () => this.basculePosture(), 'rond', 'Attaque / défense');
  private readonly capacites: HTMLButtonElement[];
  private readonly joystick = new Joystick();
  private readonly controle: Controle;
  private readonly zoneVillage = el('div');
  private villageOuvert = false;
  private choisi: number | null = null;
  private signature = '';

  constructor(private readonly o: OptionsHud) {
    this.controle = new Controle(o.siege, {
      envoie: o.envoie,
      qg: () => (this.villageOuvert ? this.fermeVillage() : this.ouvreVillage(null)),
      posture: () => this.basculePosture(),
      pause: o.pause,
    });
    const capas = herosParId(herosDe(o.etat(), o.siege)?.perso ?? '').capacites;
    this.capacites = capas.map((c, i) =>
      bouton(
        c.icone,
        () => o.envoie({ type: 'capacite', siege: o.siege, numero: i === 0 ? 0 : 1 }),
        'rond',
        c.nom,
      ),
    );
    for (const b of this.capacites) b.append(el('div', { class: 'recharge' }));
    this.element.append(
      this.zoneTactile(),
      this.ressources,
      el(
        'div',
        { class: 'boutons-haut' },
        bouton('⏸', o.pause, 'rond', 'Pause'),
        this.posture,
        bouton(
          '🏗️',
          () => (this.villageOuvert ? this.fermeVillage() : this.ouvreVillage(null)),
          'rond',
          'Construire',
        ),
      ),
      el('div', { class: 'capacites' }, ...this.capacites),
      this.joystick.element,
      this.zoneVillage,
    );
  }

  private zoneTactile(): HTMLElement {
    const zone = el('div', { class: 'zone-tactile' });
    zone.addEventListener('pointerdown', (e) => {
      const emplacement = this.o.emplacementSous(e.clientX, e.clientY);
      if (emplacement !== null) {
        this.ouvreVillage(emplacement);
        return;
      }
      if (e.pointerType === 'mouse' || e.clientX < window.innerWidth / 2) {
        zone.setPointerCapture(e.pointerId);
        this.joystick.commence(e);
        this.controle.tactile = this.joystick.direction;
      }
    });
    zone.addEventListener('pointermove', (e) => {
      this.joystick.bouge(e);
      if (this.joystick.actif) this.controle.tactile = this.joystick.direction;
    });
    const fin = (e: PointerEvent): void => {
      this.joystick.lache(e);
      if (!this.joystick.actif) this.controle.tactile = null;
    };
    zone.addEventListener('pointerup', fin);
    zone.addEventListener('pointercancel', fin);
    zone.addEventListener('contextmenu', (e) => e.preventDefault());
    return zone;
  }

  private basculePosture(): void {
    const j = joueurDe(this.o.etat(), this.o.siege);
    if (!j) return;
    this.o.envoie({
      type: 'posture',
      siege: this.o.siege,
      posture: j.posture === 'attaque' ? 'defense' : 'attaque',
    });
  }

  ouvreVillage(emplacement: number | null): void {
    this.villageOuvert = true;
    this.choisi = emplacement;
    this.signature = '';
    this.o.surChoix(emplacement);
  }

  fermeVillage(): void {
    this.villageOuvert = false;
    this.choisi = null;
    this.zoneVillage.replaceChildren();
    this.o.surChoix(null);
  }

  private majVillage(etat: Etat): void {
    if (!this.villageOuvert) return;
    const contexte = {
      etat,
      siege: this.o.siege,
      envoie: this.o.envoie,
      choisi: this.choisi,
      choisit: (e: number | null) => this.ouvreVillage(e),
      ferme: () => this.fermeVillage(),
    };
    const panneau = panneauVillage(contexte);
    // on ne remplace le panneau que s'il a changé, pour ne pas perdre un appui en cours
    const signature = panneau.outerHTML;
    if (signature === this.signature) return;
    this.signature = signature;
    this.zoneVillage.replaceChildren(panneau);
  }

  /** À appeler à chaque image. */
  tour(dt: number): void {
    const etat = this.o.etat();
    this.controle.tour(dt);
    const j = joueurDe(etat, this.o.siege);
    if (j) {
      const texte = RESSOURCES.map((r) => `${ICONES_RESSOURCES[r]} ${Math.floor(j.stock[r])}`).join('   ');
      const vague = `🎉 ${Math.ceil(etat.vague)}`;
      const complet = `${texte}   ${vague}`;
      if (this.ressources.textContent !== complet) this.ressources.textContent = complet;
      this.posture.textContent = j.posture === 'attaque' ? '⚔️' : '🛡️';
    }
    const h = herosDe(etat, this.o.siege);
    const capas = herosParId(h?.perso ?? '').capacites;
    this.capacites.forEach((b, i) => {
      const reste = h ? h.recharges[i === 0 ? 0 : 1] : 0;
      const voile = b.lastElementChild as HTMLElement | null;
      const part = h && h.reapparition <= 0 ? reste / (capas[i]?.recharge ?? 1) : 1;
      if (voile) voile.style.transform = `scaleY(${Math.min(1, part)})`;
    });
    this.majVillage(etat);
  }

  detache(): void {
    this.controle.detache();
  }
}
