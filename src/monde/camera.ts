/* La caméra du jeu : plongeante, tournée pour que chaque joueur voie sa base à gauche. Fait le lien entre
   l'écran et le sol (toucher la carte, barres de vie au-dessus des têtes). */
import { PerspectiveCamera, Vector3 } from 'three';
import { TAILLE_CARTE } from '../donnees/reglages';
import { positionQg } from '../simulation/carte';
import type { Siege, Vec } from '../simulation/types';

/** Angle de plongée, ouverture, et hauteur de sol visible (mètres) selon la forme de l'écran. */
const PLONGEE = (54 * Math.PI) / 180;
const OUVERTURE = 30;
const DISTANCE = 37;
/** Vitesse à laquelle la caméra rattrape ce qu'elle suit. */
const SOUPLESSE = 7;

export class CameraJeu {
  readonly camera = new PerspectiveCamera(OUVERTURE, 1, 2, 220);
  readonly centre: Vec = { x: 0, y: 0 };
  largeur = 1;
  hauteur = 1;
  /** Rapprochement (1 : normal, plus petit : plus près). */
  recul = 1;
  private readonly droite: Vec;
  /** Vers le haut de l'écran, au sol. */
  private readonly devant: Vec;
  private readonly tampon = new Vector3();
  /** Secousse en cours : force (mètres), qui s'éteint toute seule. */
  secousse = 0;

  constructor(siege: Siege) {
    const q = positionQg(siege);
    const m = TAILLE_CARTE / 2;
    this.droite = { x: Math.sign(m - q.x) * Math.SQRT1_2, y: Math.sign(m - q.y) * Math.SQRT1_2 };
    this.devant = { x: this.droite.y, y: -this.droite.x };
    this.centre = { ...q };
  }

  /** Direction au sol qui fait presque face à la caméra : portes et foyers des bâtiments se voient. */
  get versNous(): number {
    return Math.atan2(-this.devant.x, -this.devant.y) + 0.4;
  }

  taille(l: number, h: number): void {
    this.largeur = l;
    this.hauteur = h;
    this.camera.aspect = l / h;
    this.camera.updateProjectionMatrix();
  }

  /** Suit `but` en douceur (`dt` : 0 pour s'y placer d'un coup). */
  suit(but: Vec, dt: number): void {
    const k = dt === 0 ? 1 : 1 - Math.exp(-SOUPLESSE * dt);
    this.centre.x += (but.x - this.centre.x) * k;
    this.centre.y += (but.y - this.centre.y) * k;
    this.secousse = Math.max(0, this.secousse - dt * (1.2 + this.secousse * 5));
    const d = DISTANCE * this.recul;
    const recul = Math.cos(PLONGEE) * d;
    const tremble = (): number => (Math.random() - 0.5) * this.secousse;
    // on vise un peu devant le héros vers le bas : le HUD occupe le bas de l'écran
    const cx = this.centre.x - this.devant.x * 1.6;
    const cy = this.centre.y - this.devant.y * 1.6;
    this.camera.position.set(
      cx - this.devant.x * recul + tremble(),
      Math.sin(PLONGEE) * d,
      cy - this.devant.y * recul + tremble(),
    );
    this.camera.lookAt(cx, 0.6 + tremble(), cy);
    this.camera.updateMatrixWorld();
  }

  versEcran(p: Vec, z = 0): { x: number; y: number } {
    const v = this.tampon.set(p.x, z, p.y).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.largeur, y: ((1 - v.y) / 2) * this.hauteur };
  }

  /** Le point du sol (hauteur `z`) sous ce point de l'écran. */
  versSol(x: number, y: number, z = 0): Vec {
    const v = this.tampon.set((x / this.largeur) * 2 - 1, 1 - (y / this.hauteur) * 2, 0.5);
    v.unproject(this.camera).sub(this.camera.position);
    const k = (z - this.camera.position.y) / Math.min(-1e-3, v.y);
    return { x: this.camera.position.x + v.x * k, y: this.camera.position.z + v.z * k };
  }

  /** Pixels par mètre au centre de l'écran. */
  get echelle(): number {
    const a = this.versEcran(this.centre);
    const b = this.versEcran({ x: this.centre.x + this.droite.x, y: this.centre.y + this.droite.y });
    return Math.hypot(b.x - a.x, b.y - a.y);
  }

  visible(p: Vec, marge = 0): boolean {
    const e = this.versEcran(p);
    const m = marge * 30;
    return e.x > -m && e.y > -m && e.x < this.largeur + m && e.y < this.hauteur + m;
  }

  /** Déplacement au sol qui correspond à un glissement de l'écran, en mètres. */
  glisse(dx: number, dy: number): Vec {
    return {
      x: this.droite.x * dx - this.devant.x * dy,
      y: this.droite.y * dx - this.devant.y * dy,
    };
  }

  /** Tourne un point de la carte pour la minicarte (0 à 1, base du joueur à gauche). */
  surMinicarte(p: Vec): { x: number; y: number } {
    const c = TAILLE_CARTE / 2;
    const dx = (p.x - c) / TAILLE_CARTE;
    const dy = (p.y - c) / TAILLE_CARTE;
    return {
      x: 0.5 + (dx * this.droite.x + dy * this.droite.y) * Math.SQRT1_2,
      y: 0.5 - (dx * this.devant.x + dy * this.devant.y) * Math.SQRT1_2,
    };
  }

  depuisMinicarte(u: number, v: number): Vec {
    const a = (u - 0.5) * Math.SQRT2 * TAILLE_CARTE;
    const b = -(v - 0.5) * Math.SQRT2 * TAILLE_CARTE;
    return {
      x: TAILLE_CARTE / 2 + this.droite.x * a + this.devant.x * b,
      y: TAILLE_CARTE / 2 + this.droite.y * a + this.devant.y * b,
    };
  }
}
