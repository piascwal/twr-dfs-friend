/* Les trois boutons de capacité : appuyé, on voit la zone ; lâché, elle part (sauf si le doigt a glissé
   loin). Un voile tourne pendant la recharge, un éclat signale qu'elle est prête. */
import { HEROS } from '../donnees/reglages';
import { lettreDe } from '../jeu/commandes';
import type { Numero } from '../jeu/controle';
import { capaciteDe } from '../simulation/capacites';
import { statsHeros } from '../simulation/progression';
import type { Etat, Heros } from '../simulation/types';
import { el } from './dom';
import { html } from './hud-heros';
import { icone } from './icones';
import { iconeCapaciteDe } from './icones-capacites';

/** Pixels : un doigt qui a glissé plus loin en lâchant une capacité l'annule. */
const GLISSE_ANNULE = 90;
const ACTIONS = ['capacite1', 'capacite2', 'ultime'] as const;

interface Bouton {
  element: HTMLElement;
  dessin: HTMLElement;
  reste: HTMLElement;
  pret: boolean;
}

export class BoutonsCapacites {
  readonly element = el('div', { class: 'capacites' });
  private readonly boutons: Bouton[];

  constructor(
    private readonly lance: (n: Numero) => void,
    private readonly apercu: (n: Numero | null) => void,
  ) {
    this.boutons = ACTIONS.map((action, i) => this.cree(i as Numero, lettreDe(action)));
  }

  private cree(n: Numero, lettre: string): Bouton {
    const dessin = el('span', { class: 'dessin' });
    const reste = el('em');
    const b = el(
      'button',
      { class: n === 2 ? 'capa ultime' : 'capa' },
      dessin,
      el('i', { class: 'voile' }),
      reste,
    );
    b.append(el('kbd', {}, lettre));
    let depart: { x: number; y: number } | null = null;
    b.addEventListener('pointerdown', (e) => {
      depart = { x: e.clientX, y: e.clientY };
      b.setPointerCapture(e.pointerId);
      this.apercu(n);
    });
    const lache = (e: PointerEvent, valide: boolean): void => {
      if (!depart) return;
      const loin = Math.hypot(e.clientX - depart.x, e.clientY - depart.y) > GLISSE_ANNULE;
      depart = null;
      this.apercu(null);
      if (valide && !loin) this.lance(n);
    };
    b.addEventListener('pointerup', (e) => lache(e, true));
    b.addEventListener('pointercancel', (e) => lache(e, false));
    this.element.append(b);
    return { element: b, dessin, reste, pret: true };
  }

  tour(etat: Etat, h: Heros): void {
    const s = statsHeros(etat, h);
    this.boutons.forEach((b, i) => {
      const c = capaciteDe(h, i);
      const verrou = i === 2 && h.niveau < HEROS.niveauUltime;
      const recharge = h.recharges[i as Numero];
      const total = c.recharge * (i === 2 ? s.rechargeUltime : s.recharge);
      b.element.style.setProperty('--part', Math.min(1, recharge / total).toFixed(3));
      b.element.title = c.nom;
      const pret = !verrou && recharge <= 0;
      if (pret && !b.pret) this.eclate(b.element);
      b.pret = pret;
      b.element.classList.toggle('verrou', verrou);
      b.element.classList.toggle('pret', pret && h.reapparition <= 0);
      html(b.dessin, verrou ? icone('verrou') : iconeCapaciteDe(h, i));
      html(b.reste, verrou ? `Niv. ${HEROS.niveauUltime}` : recharge > 0 ? String(Math.ceil(recharge)) : '');
    });
  }

  private eclate(e: HTMLElement): void {
    e.classList.remove('eclat');
    void e.offsetWidth;
    e.classList.add('eclat');
  }
}
