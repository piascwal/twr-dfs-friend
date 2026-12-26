/* Ce que les capacités font surgir : cristaux et rochers peints d'avance, et créatures fantômes prises aux
   planches des monstres. */
import { Color, SRGBColorSpace } from 'three';
import type { Vec } from '../../simulation/types';
import { PEINTURES, type Figures } from '../personnages/figures';
import type { Animation } from '../personnages/planches';
import { hauteurMarche } from '../relief';

export type ModeleSolide = 'pic' | 'roc' | 'rodeur' | 'taureau' | 'titan';

/** Taille debout de chaque créature (mètres d'écran, pour une taille de 1). */
const CREATURES: Partial<Record<ModeleSolide, number>> = { rodeur: 1.5, taureau: 1.7, titan: 1.7 };

export interface Solide {
  modele: ModeleSolide;
  x: number;
  y: number;
  delai: number;
  duree: number;
  taille: number;
  cap: number;
  couleur: number;
  /** Mètres parcourus vers l'avant pendant sa vie (créatures). */
  avance?: number;
}

export class Solides {
  private figures: Figures | null = null;
  private images: Partial<Record<ModeleSolide, Animation>> = {};
  private droite: Vec = { x: 1, y: 0 };
  private liste: (Solide & { age: number })[] = [];

  /** Donne de quoi dessiner ; sans cela, les effets se passent de volumes (menus). */
  branche(figures: Figures, images: Partial<Record<ModeleSolide, Animation>>, droite: Vec): void {
    this.figures = figures;
    this.images = images;
    this.droite = droite;
  }

  ajoute(s: Solide): void {
    if (this.figures) this.liste.push({ ...s, age: -s.delai });
  }

  tour(dt: number): void {
    for (const s of this.liste) {
      s.age += dt;
      if (s.age > 0 && s.age < s.duree) this.dessine(s, s.age / s.duree);
    }
    this.liste = this.liste.filter((s) => s.age < s.duree);
  }

  private dessine(s: Solide & { age: number }, t: number): void {
    const anim = this.images[s.modele];
    if (!anim) return;
    const debout = CREATURES[s.modele];
    const c = new Color(s.couleur).getRGB(new Color(), SRGBColorSpace);
    const [vx, vy] = [Math.sin(s.cap), Math.cos(s.cap)];
    const loin = debout ? (s.avance ?? 0) * t : 0;
    const [x, y] = [s.x + vx * loin, s.y + vy * loin];
    const rebond = 1 + Math.sin(Math.min(1, t * 5) * Math.PI) * 0.16;
    const surgi = (Math.min(1, t * 7) - 1) * 1.6 * s.taille - Math.max(0, t - 0.75) * 5 * s.taille;
    this.figures?.montre(anim, {
      x,
      y,
      z: hauteurMarche(x, y) + (debout ? 0 : surgi),
      taille: s.taille * (debout ?? rebond),
      image: Math.floor(s.age * anim.fps) % anim.images,
      gauche: vx * this.droite.x + vy * this.droite.y < 0,
      teinte: [0.25 + c.r * 0.75, 0.25 + c.g * 0.75, 0.25 + c.b * 0.75],
      peinture: PEINTURES.tout,
      eclair: debout ? 0.15 : Math.max(0, 0.5 - t * 2),
      opacite: debout ? Math.min(0.75, (1 - t) * 1.5) : 1,
    });
  }
}
