/* La toile transparente posée sur le monde : barres de vie, chiffres, pastilles. Nette à toute densité. */
import type { Etat, Siege } from '../../simulation/types';
import type { Monde } from '../monde';
import { Barres } from './barres';
import { Chiffres } from './chiffres';
import { Pastilles } from './pastilles';

/** Pixels de la toile par pixel de page : au-delà, un téléphone passe son temps à la recopier. */
const FINESSE = matchMedia('(pointer: coarse)').matches ? 1.5 : 2;

export class Dessus {
  private readonly c: CanvasRenderingContext2D;
  private readonly barres: Barres;
  private readonly chiffres: Chiffres;
  private readonly pastilles: Pastilles;

  constructor(
    private readonly toile: HTMLCanvasElement,
    private readonly monde: Monde,
    siege: Siege,
    nom: (perso: string) => string,
  ) {
    const c = toile.getContext('2d');
    if (!c) throw new Error('canvas 2D indisponible');
    this.c = c;
    this.barres = new Barres(monde, siege, nom);
    this.chiffres = new Chiffres(monde, siege);
    this.pastilles = new Pastilles(monde, siege);
  }

  image(etat: Etat, dt: number): void {
    const { largeur, hauteur } = this.monde.camera;
    const d = Math.min(FINESSE, window.devicePixelRatio || 1);
    const [l, h] = [Math.round(largeur * d), Math.round(hauteur * d)];
    if (this.toile.width !== l || this.toile.height !== h) [this.toile.width, this.toile.height] = [l, h];
    this.c.setTransform(d, 0, 0, d, 0, 0);
    this.c.clearRect(0, 0, largeur, hauteur);
    this.pastilles.dessine(this.c, etat, this.monde.temps);
    this.barres.dessine(this.c, etat, dt);
    this.chiffres.dessine(this.c, etat, dt);
  }

  efface(): void {
    this.c.setTransform(1, 0, 0, 1, 0, 0);
    this.c.clearRect(0, 0, this.toile.width, this.toile.height);
  }
}
