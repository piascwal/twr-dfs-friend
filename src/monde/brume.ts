/* Brouillard de guerre (affichage seulement) : on ne voit que ce qui est près de ses héros, troupes et
   bâtiments. Ce qui a déjà été vu reste sombre et bleuté, le reste se perd dans la nuit. */
import { CASE, PLANTES } from '../donnees/reglages';
import { CASES } from '../simulation/terrain';
import type { Etat, Siege, Vec } from '../simulation/types';
import { UNIFORMES } from './uniformes';

const VUE = { heros: 15, qg: 20, tour: 14, batiment: 10, unite: 9, fin: 24 };
/** Secondes entre deux calculs de ce qui est vu, et vitesse à laquelle la brume se lève. */
const PERIODE = 0.12;
const LEVEE = 7;

const indice = (p: Vec): number => {
  const x = Math.floor(p.x / CASE);
  const y = Math.floor(p.y / CASE);
  return x >= 0 && y >= 0 && x < CASES && y < CASES ? y * CASES + x : -1;
};

export class Brume {
  readonly explore = new Uint8Array(CASES * CASES);
  readonly visible = new Uint8Array(CASES * CASES);
  private readonly douce = new Float32Array(CASES * CASES * 2);
  private attente = 0;

  constructor() {
    this.pose();
  }

  private eclaire(p: Vec, rayon: number): void {
    const r = Math.ceil(rayon / CASE);
    const cx = Math.floor(p.x / CASE);
    const cy = Math.floor(p.y / CASE);
    for (let y = Math.max(0, cy - r); y <= Math.min(CASES - 1, cy + r); y++)
      for (let x = Math.max(0, cx - r); x <= Math.min(CASES - 1, cx + r); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 > (rayon / CASE) ** 2) continue;
        this.visible[y * CASES + x] = this.explore[y * CASES + x] = 1;
      }
  }

  private calcule(etat: Etat, siege: Siege, devoile: Vec | null): void {
    const vivant = etat.joueurs.find((j) => j.siege === siege)?.vivant !== false;
    this.visible.fill(vivant ? 0 : 1);
    if (!vivant) this.explore.fill(1);
    for (const h of etat.heros) if (h.siege === siege && h.reapparition <= 0) this.eclaire(h.pos, VUE.heros);
    for (const b of etat.batiments)
      if (b.siege === siege)
        this.eclaire(b.pos, b.type === 'qg' ? VUE.qg : b.type === 'tour' ? VUE.tour : VUE.batiment);
    for (const u of etat.unites) if (u.camp === siege) this.eclaire(u.pos, VUE.unite);
    for (const r of etat.reveles) if (r.siege === siege) this.eclaire(r.pos, PLANTES.rayonPhare);
    if (devoile) this.eclaire(devoile, VUE.fin);
  }

  /** Suit la partie ; `devoile` : endroit montré quoi qu'il arrive (la citadelle qui tombe). */
  tour(etat: Etat, siege: Siege, devoile: Vec | null, dt: number): void {
    this.attente -= dt;
    if (this.attente <= 0) {
      this.attente = PERIODE;
      this.calcule(etat, siege, devoile);
    }
    const k = 1 - Math.exp(-LEVEE * dt);
    for (let i = 0; i < CASES * CASES; i++) {
      const [v, e] = [i * 2, i * 2 + 1];
      this.douce[v] = (this.douce[v] ?? 0) + ((this.visible[i] ?? 0) - (this.douce[v] ?? 0)) * k;
      this.douce[e] = (this.douce[e] ?? 0) + ((this.explore[i] ?? 0) - (this.douce[e] ?? 0)) * k;
    }
    this.pose();
  }

  private pose(): void {
    const t = UNIFORMES.uBrume.value;
    const d = t.image.data as Uint8Array;
    for (let i = 0; i < d.length; i++) d[i] = (this.douce[i] ?? 0) * 255;
    t.needsUpdate = true;
  }

  estVisible(p: Vec): boolean {
    return this.visible[indice(p)] === 1;
  }

  estExplore(p: Vec): boolean {
    return this.explore[indice(p)] === 1;
  }
}
