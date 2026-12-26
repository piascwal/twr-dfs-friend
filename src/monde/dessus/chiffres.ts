/* Chiffres de dégâts qui s'envolent autour du héros du joueur. */
import type { Etat, Siege } from '../../simulation/types';
import type { Coup } from '../personnages/troupe';
import type { Monde } from '../monde';
import { hauteurMarche } from '../relief';

/** Rayon autour de son héros, durée (s), montée (m), nombre au plus et seuil d'un gros coup. */
const REGLAGES = { rayon: 14, duree: 0.8, montee: 1.5, max: 40, gros: 90 };

interface Chiffre extends Coup {
  age: number;
  cote: number;
  couleur: string;
  grand: boolean;
}

export class Chiffres {
  private liste: Chiffre[] = [];

  constructor(
    private readonly monde: Monde,
    private readonly siege: Siege,
  ) {}

  private ajoute(etat: Etat): void {
    const moi = etat.heros.find((h) => h.siege === this.siege);
    if (!moi) return;
    for (const c of [...this.monde.troupe.coups, ...this.monde.base.coups]) {
      const recu = c.id === moi.id;
      if (!recu && Math.hypot(c.pos.x - moi.pos.x, c.pos.y - moi.pos.y) > REGLAGES.rayon) continue;
      const allie = etat.unites.some((u) => u.id === c.id && u.camp === this.siege);
      if (allie) continue;
      const grand = c.perte >= REGLAGES.gros;
      this.liste.push({
        ...c,
        age: 0,
        cote: Math.random() - 0.5,
        grand,
        couleur: recu ? '#ff6a5c' : grand ? '#ffd45c' : '#ffffff',
      });
    }
    this.liste = this.liste.slice(-REGLAGES.max);
  }

  dessine(c: CanvasRenderingContext2D, etat: Etat, dt: number): void {
    this.ajoute(etat);
    c.textAlign = 'center';
    c.lineJoin = 'round';
    for (const x of this.liste) {
      x.age += dt;
      const t = x.age / REGLAGES.duree;
      const z =
        hauteurMarche(x.pos.x, x.pos.y) + x.hauteur + Math.sin(Math.min(1, t) * 1.7) * REGLAGES.montee;
      const p = this.monde.camera.versEcran(x.pos, z);
      const taille = (x.grand ? 27 : 18) * (t < 0.14 ? 1.6 - t * 4.2 : 1);
      c.globalAlpha = Math.max(0, Math.min(1, (1 - t) * 2.4));
      c.font = `italic 800 ${Math.round(taille)}px "Barlow Condensed", system-ui, sans-serif`;
      c.lineWidth = taille * 0.16;
      c.strokeStyle = 'rgba(20,8,6,0.9)';
      const sx = p.x + x.cote * 44 * t;
      c.strokeText(String(Math.round(x.perte)), sx, p.y);
      c.fillStyle = x.couleur;
      c.fillText(String(Math.round(x.perte)), sx, p.y);
    }
    c.globalAlpha = 1;
    this.liste = this.liste.filter((x) => x.age < REGLAGES.duree);
  }
}
