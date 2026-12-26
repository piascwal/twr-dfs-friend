/* Les ordres donnés au pointeur sur le monde : cliquer pour marcher, garder appuyé pour guider, cliquer un
   ennemi pour l'attaquer, un emplacement ou un bâtiment à soi pour ouvrir sa fiche. */
import type { Vec } from '../simulation/types';
import type { Cible } from './visee';

/** Secondes entre deux ordres quand on glisse, mètres pour en renvoyer un, et pixels d'un vrai glissement. */
const GLISSE = { periode: 0.12, ecart: 0.6, pixels: 10 };

export interface OptionsOrdres {
  vise: (x: number, y: number) => Cible;
  /** Le sol sous ce point de l'écran, quoi qu'il y ait dessus. */
  sol: (x: number, y: number) => Vec;
  va: (p: Vec, nouveau: boolean) => void;
  attaque: (id: number, pos: Vec) => void;
  /** Emplacement ou bâtiment à soi ; null : clic à côté (la fiche se ferme). */
  choisit: (c: Extract<Cible, { genre: 'emplacement' | 'batiment' }> | null) => void;
}

interface Appui {
  id: number;
  x: number;
  y: number;
  /** Position actuelle du doigt : l'ordre suit même si seule la caméra bouge. */
  ici: Vec;
  glisse: boolean;
  /** Fiche à ouvrir si on relâche sans glisser. */
  fiche: Extract<Cible, { genre: 'emplacement' | 'batiment' }> | null;
  marche: boolean;
}

export class Ordres {
  readonly element = document.createElement('div');
  private appui: Appui | null = null;
  private attente = 0;
  private dernier: Vec = { x: 0, y: 0 };

  constructor(private readonly o: OptionsOrdres) {
    this.element.className = 'zone-ordres';
    this.element.addEventListener('pointerdown', (e) => this.presse(e));
    this.element.addEventListener('pointermove', (e) => this.bouge(e));
    this.element.addEventListener('pointerup', (e) => this.lache(e, true));
    this.element.addEventListener('pointercancel', (e) => this.lache(e, false));
  }

  private presse(e: PointerEvent): void {
    if (this.appui || e.button === 1) return;
    this.element.setPointerCapture(e.pointerId);
    const c = this.o.vise(e.clientX, e.clientY);
    const droit = e.button === 2;
    const fiche = !droit && (c.genre === 'emplacement' || c.genre === 'batiment') ? c : null;
    const marche = c.genre === 'sol' || (droit && c.genre !== 'ennemi');
    this.appui = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      ici: { x: e.clientX, y: e.clientY },
      glisse: false,
      fiche,
      marche,
    };
    if (c.genre === 'ennemi') this.o.attaque(c.id, c.pos);
    if (c.genre === 'sol') this.ordonne(c.pos, true);
    if (!fiche) this.o.choisit(null);
  }

  private ordonne(p: Vec, nouveau: boolean): void {
    this.dernier = p;
    this.attente = GLISSE.periode;
    this.o.va(p, nouveau);
  }

  private bouge(e: PointerEvent): void {
    const a = this.appui;
    if (!a || a.id !== e.pointerId) return;
    a.ici = { x: e.clientX, y: e.clientY };
    if (Math.hypot(e.clientX - a.x, e.clientY - a.y) < GLISSE.pixels || a.glisse) return;
    a.glisse = true;
    a.fiche = null;
    a.marche = true;
  }

  private lache(e: PointerEvent, valide: boolean): void {
    const a = this.appui;
    if (!a || a.id !== e.pointerId) return;
    this.appui = null;
    if (valide && a.fiche) this.o.choisit(a.fiche);
  }

  /** À appeler à chaque image : le héros suit le pointeur tenu. */
  tour(dt: number): void {
    this.attente -= dt;
    const a = this.appui;
    if (!a?.marche || !a.glisse || this.attente > 0) return;
    const p = this.o.sol(a.ici.x, a.ici.y);
    if (Math.hypot(p.x - this.dernier.x, p.y - this.dernier.y) > GLISSE.ecart) this.ordonne(p, false);
  }
}
