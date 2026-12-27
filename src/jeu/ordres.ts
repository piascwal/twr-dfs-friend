/* Les gestes sur le monde : toucher pour marcher, attaquer un ennemi ou ouvrir la fiche d'un bâtiment ; glisser
   le doigt pour déplacer la carte, pincer pour zoomer. À la souris, garder appuyé guide le héros, la molette zoome
   et le bouton du milieu déplace la carte. */
import type { Vec } from '../simulation/types';
import type { Cible } from './visee';

/** Secondes entre deux ordres quand on glisse, mètres pour en renvoyer un, et pixels d'un vrai glissement. */
const GLISSE = { periode: 0.12, ecart: 0.6, pixels: 10 };
/** Zoom par cran de molette. */
const MOLETTE = 0.0012;

export interface OptionsOrdres {
  vise: (x: number, y: number) => Cible;
  /** Le sol sous ce point de l'écran, quoi qu'il y ait dessus. */
  sol: (x: number, y: number) => Vec;
  /** Déplace la carte (pixels) ; zoome autour d'un point de l'écran. */
  glisse: (dx: number, dy: number) => void;
  zoome: (facteur: number, ancre: Vec) => void;
  va: (p: Vec, nouveau: boolean) => void;
  attaque: (id: number, pos: Vec) => void;
  /** Emplacement ou bâtiment à soi ; null : clic à côté (la fiche se ferme). */
  choisit: (c: Extract<Cible, { genre: 'emplacement' | 'batiment' }> | null) => void;
}

interface Appui {
  x: number;
  y: number;
  /** Position actuelle : l'ordre suit même si seule la caméra bouge. */
  ici: Vec;
  /** Ce que fait le glissement : guider le héros (souris) ou déplacer la carte (doigt, bouton du milieu). */
  tire: 'heros' | 'carte';
  glisse: boolean;
  cible: Cible;
}

export class Ordres {
  readonly element = document.createElement('div');
  /** Doigts posés (ou souris enfoncée). */
  private readonly appuis = new Map<number, Appui>();
  private attente = 0;
  private dernier: Vec = { x: 0, y: 0 };

  constructor(private readonly o: OptionsOrdres) {
    this.element.className = 'zone-ordres';
    this.element.addEventListener('pointerdown', (e) => this.presse(e));
    this.element.addEventListener('pointermove', (e) => this.bouge(e));
    this.element.addEventListener('pointerup', (e) => this.lache(e, true));
    this.element.addEventListener('pointercancel', (e) => this.lache(e, false));
    this.element.addEventListener('wheel', (e) => this.roule(e), { passive: false });
  }

  private presse(e: PointerEvent): void {
    if (this.appuis.size > 1) return;
    e.preventDefault();
    this.element.setPointerCapture(e.pointerId);
    const ici = { x: e.clientX, y: e.clientY };
    const milieu = e.button === 1;
    const souris = e.pointerType === 'mouse';
    const cible = this.viseAvec(e);
    const appui: Appui = { ...ici, ici, tire: souris && !milieu ? 'heros' : 'carte', glisse: milieu, cible };
    this.appuis.set(e.pointerId, appui);
    // deux doigts : on pince, plus aucun des deux ne donne d'ordre
    if (this.appuis.size > 1) for (const a of this.appuis.values()) a.glisse = true;
    else if (souris && !milieu) this.obeis(cible, false);
  }

  /** Ce que désigne l'appui ; le clic droit traverse les bâtiments à soi : il fait toujours marcher. */
  private viseAvec(e: PointerEvent): Cible {
    const c = this.o.vise(e.clientX, e.clientY);
    const fiche = c.genre === 'emplacement' || c.genre === 'batiment';
    return e.button === 2 && fiche ? { genre: 'sol', pos: this.o.sol(e.clientX, e.clientY) } : c;
  }

  /** Donne l'ordre visé ; une fiche ne s'ouvre qu'en relâchant (`fini`). */
  private obeis(c: Cible, fini: boolean): void {
    if (c.genre === 'emplacement' || c.genre === 'batiment') {
      if (fini) this.o.choisit(c);
      return;
    }
    if (c.genre === 'ennemi') this.o.attaque(c.id, c.pos);
    else this.ordonne(c.pos, true);
    this.o.choisit(null);
  }

  private ordonne(p: Vec, nouveau: boolean): void {
    this.dernier = p;
    this.attente = GLISSE.periode;
    this.o.va(p, nouveau);
  }

  private bouge(e: PointerEvent): void {
    const a = this.appuis.get(e.pointerId);
    if (!a) return;
    const [autre] = [...this.appuis.values()].filter((b) => b !== a);
    const avant = a.ici;
    if (!a.glisse && Math.hypot(e.clientX - a.x, e.clientY - a.y) < GLISSE.pixels) return;
    a.glisse = true;
    a.ici = { x: e.clientX, y: e.clientY };
    if (autre) this.pince(avant, a.ici, autre.ici);
    else if (a.tire === 'carte') this.o.glisse(a.ici.x - avant.x, a.ici.y - avant.y);
  }

  /** Un doigt a bougé pendant que l'autre tient : on zoome autour de leur milieu. */
  private pince(avant: Vec, ici: Vec, autre: Vec): void {
    const ecart = (p: Vec): number => Math.max(20, Math.hypot(p.x - autre.x, p.y - autre.y));
    this.o.zoome(ecart(avant) / ecart(ici), { x: (ici.x + autre.x) / 2, y: (ici.y + autre.y) / 2 });
  }

  private roule(e: WheelEvent): void {
    e.preventDefault();
    this.o.zoome(Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * MOLETTE), { x: e.clientX, y: e.clientY });
  }

  private lache(e: PointerEvent, valide: boolean): void {
    const a = this.appuis.get(e.pointerId);
    if (!a) return;
    this.appuis.delete(e.pointerId);
    if (!valide || a.glisse) return;
    // au doigt, l'ordre part en relâchant : on sait alors que ce n'était pas un glissement
    if (a.tire === 'carte') this.obeis(this.o.vise(a.x, a.y), true);
    else if (a.cible.genre === 'emplacement' || a.cible.genre === 'batiment') this.obeis(a.cible, true);
  }

  /** À appeler à chaque image : le héros suit la souris tenue. */
  tour(dt: number): void {
    this.attente -= dt;
    const [a] = this.appuis.values();
    if (!a || a.tire !== 'heros' || !a.glisse || this.attente > 0) return;
    const p = this.o.sol(a.ici.x, a.ici.y);
    if (Math.hypot(p.x - this.dernier.x, p.y - this.dernier.y) > GLISSE.ecart) this.ordonne(p, false);
  }
}
