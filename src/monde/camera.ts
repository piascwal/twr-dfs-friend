/* La caméra du jeu : isométrique, tournée pour que chaque joueur voie sa base à gauche. Fait le lien entre
   l'écran et le sol (toucher la carte, barres de vie au-dessus des têtes). */
import { OrthographicCamera, Vector3 } from 'three';
import { TAILLE_CARTE } from '../donnees/reglages';
import { borneCarte, positionQg } from '../simulation/carte';
import type { Siege, Vec } from '../simulation/types';
import { aPlat, auSol, axesDe, COS, LOIN, PRES, RECUL, SIN, type Axes } from './projection';

/** Mètres d'écran visibles de haut en bas. */
const HAUTEUR_VUE = 19;
/** Du plus près au plus loin, autour de la vue normale. */
export const ZOOM = { pres: 0.75, loin: 1.9 };
/** On vise un peu plus bas que le héros : le HUD occupe le bas de l'écran. */
const DECALAGE = 1.1;
/** Vitesse à laquelle la caméra rattrape ce qu'elle suit. */
const SOUPLESSE = 7;

export class CameraJeu {
  readonly camera = new OrthographicCamera(-1, 1, 1, -1, PRES, LOIN);
  readonly axes: Axes;
  readonly centre: Vec;
  largeur = 1;
  hauteur = 1;
  /** Rapprochement (1 : normal, plus petit : plus près). */
  recul = 1;
  /** Secousse en cours : force (mètres), qui s'éteint toute seule. */
  secousse = 0;
  /** Milieu de l'écran, à plat. */
  private readonly milieu: Vec = { x: 0, y: 0 };
  private readonly cible = new Vector3();

  constructor(siege: Siege) {
    this.axes = axesDe(siege);
    this.centre = { ...positionQg(siege) };
  }

  taille(l: number, h: number): void {
    this.largeur = l;
    this.hauteur = h;
  }

  /** Glisse la vue avec le doigt (pixels), sans sortir de la carte. */
  glisse(dx: number, dy: number): void {
    const p = aPlat(this.axes, this.centre);
    const c = auSol(this.axes, { x: p.x - dx / this.echelle, y: p.y + dy / this.echelle });
    this.centre.x = borneCarte(c.x);
    this.centre.y = borneCarte(c.y);
  }

  /** Rapproche (facteur < 1) ou éloigne ; `ancre` : point de l'écran qui reste en place. */
  zoome(facteur: number, ancre: Vec | null = null): void {
    const avant = this.echelle;
    this.recul = Math.min(ZOOM.loin, Math.max(ZOOM.pres, this.recul * facteur));
    if (!ancre) return;
    const ecart = this.echelle / avant - 1;
    this.glisse((this.largeur / 2 - ancre.x) * ecart, (this.hauteur / 2 - ancre.y) * ecart);
  }

  /** Pixels par mètre d'écran. */
  get echelle(): number {
    return this.hauteur / (HAUTEUR_VUE * this.recul);
  }

  /** Suit `but` en douceur (`dt` : 0 pour s'y placer d'un coup). */
  suit(but: Vec, dt: number): void {
    const k = dt === 0 ? 1 : 1 - Math.exp(-SOUPLESSE * dt);
    this.centre.x += (but.x - this.centre.x) * k;
    this.centre.y += (but.y - this.centre.y) * k;
    this.secousse = Math.max(0, this.secousse - dt * (1.2 + this.secousse * 5));
    const tremble = (): number => (Math.random() - 0.5) * this.secousse;
    // calé sur les pixels de l'écran : l'image ne scintille pas quand la vue glisse
    const pixel = this.echelle * Math.min(2, globalThis.devicePixelRatio || 1);
    const cale = (v: number): number => Math.round(v * pixel) / pixel;
    const p = aPlat(this.axes, this.centre);
    this.milieu.x = cale(p.x + tremble());
    this.milieu.y = cale(p.y - DECALAGE + tremble());
    this.place();
  }

  /** La caméra ne bouge que dans le plan de l'écran : la profondeur d'un point ne change jamais. */
  private place(): void {
    const { droite, devant } = this.axes;
    const { x: u, y: v } = this.milieu;
    const m = TAILLE_CARTE / 2;
    const [x, z] = [m + droite.x * u + devant.x * v * SIN, m + droite.y * u + devant.y * v * SIN];
    const c = this.camera;
    c.position.set(x - devant.x * COS * RECUL, v * COS + SIN * RECUL, z - devant.y * COS * RECUL);
    c.lookAt(this.cible.set(x, v * COS, z));
    const [l, h] = [this.largeur / this.echelle / 2, this.hauteur / this.echelle / 2];
    [c.left, c.right, c.top, c.bottom] = [-l, l, h, -h];
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }

  /** Rectangle visible, à plat. */
  get cadre(): { gauche: number; droite: number; bas: number; haut: number } {
    const [l, h] = [this.largeur / this.echelle / 2, this.hauteur / this.echelle / 2];
    const { x, y } = this.milieu;
    return { gauche: x - l, droite: x + l, bas: y - h, haut: y + h };
  }

  versEcran(p: Vec, z = 0): Vec {
    const a = aPlat(this.axes, p, z);
    const e = this.echelle;
    return {
      x: this.largeur / 2 + (a.x - this.milieu.x) * e,
      y: this.hauteur / 2 - (a.y - this.milieu.y) * e,
    };
  }

  /** Le point du sol (hauteur `z`) sous ce point de l'écran. */
  versSol(x: number, y: number, z = 0): Vec {
    const e = this.echelle;
    const plat = {
      x: this.milieu.x + (x - this.largeur / 2) / e,
      y: this.milieu.y - (y - this.hauteur / 2) / e,
    };
    return auSol(this.axes, plat, z);
  }

  visible(p: Vec, marge = 0): boolean {
    const e = this.versEcran(p);
    const m = marge * this.echelle;
    return e.x > -m && e.y > -m && e.x < this.largeur + m && e.y < this.hauteur + m;
  }

  /** Tourne un point de la carte pour la minicarte (0 à 1, base du joueur à gauche). */
  surMinicarte(p: Vec): Vec {
    const { droite, devant } = this.axes;
    const c = TAILLE_CARTE / 2;
    const dx = (p.x - c) / TAILLE_CARTE;
    const dy = (p.y - c) / TAILLE_CARTE;
    return {
      x: 0.5 + (dx * droite.x + dy * droite.y) * Math.SQRT1_2,
      y: 0.5 - (dx * devant.x + dy * devant.y) * Math.SQRT1_2,
    };
  }

  depuisMinicarte(u: number, v: number): Vec {
    const { droite, devant } = this.axes;
    const a = (u - 0.5) * Math.SQRT2 * TAILLE_CARTE;
    const b = -(v - 0.5) * Math.SQRT2 * TAILLE_CARTE;
    return {
      x: TAILLE_CARTE / 2 + droite.x * a + devant.x * b,
      y: TAILLE_CARTE / 2 + droite.y * a + devant.y * b,
    };
  }
}
