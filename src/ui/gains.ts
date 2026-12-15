/* Gains d'un coup (prime d'un ennemi abattu, colis, boss…) : un « +N » s'envole sous la ressource
   concernée, pour qu'on voie d'où viennent l'argent et les lauriers. La production régulière n'en fait pas. */
import { RESSOURCES } from './couts';
import type { Joueur, Stock } from '../simulation/types';

/** Secondes pendant lesquelles on cumule les petites primes avant d'afficher un seul « +N ». */
const CUMUL = 0.5;
/** Durée de l'envol (doit suivre l'animation CSS `.gain`). */
const DUREE_MS = 1300;

export class Gains {
  private avant: Stock | null = null;
  private cumul: Stock = { materiaux: 0, argent: 0, reputation: 0 };
  private horloge = 0;

  constructor(private readonly ressources: HTMLElement) {}

  /** `revenus` : production par seconde du joueur, retirée de l'écart pour ne garder que les primes. */
  suit(j: Joueur, revenus: Stock, dt: number): void {
    const avant = this.avant;
    this.avant = { ...j.stock };
    if (!avant) return;
    for (const k of RESSOURCES) {
      const prime = j.stock[k] - avant[k] - revenus[k] * dt;
      if (prime > 0.2) this.cumul[k] += prime;
    }
    this.horloge += dt;
    if (this.horloge < CUMUL) return;
    this.horloge = 0;
    RESSOURCES.forEach((k, i) => {
      if (this.cumul[k] >= 1) this.envol(i, Math.round(this.cumul[k]));
      this.cumul[k] = 0;
    });
  }

  private envol(index: number, n: number): void {
    const cible = this.ressources.children[index];
    if (!cible) return;
    const r = cible.getBoundingClientRect();
    const e = document.createElement('span');
    e.className = 'gain';
    e.textContent = `+${n}`;
    e.style.left = `${r.left + r.width / 2}px`;
    e.style.top = `${r.bottom}px`;
    document.body.append(e);
    setTimeout(() => e.remove(), DUREE_MS);
  }
}
