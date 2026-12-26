/* La fin d'une partie : on repère la citadelle qui vient de tomber, la vue y glisse, on la regarde
   s'effondrer, puis l'écran de fin s'ouvre. */
import type { Monde } from '../monde/monde';
import { positionQg } from '../simulation/carte';
import { joueurDe } from '../simulation/etat';
import type { Etat, Siege } from '../simulation/types';

/** Secondes à regarder la citadelle tomber avant l'écran de fin. */
const DUREE = 3.8;

export class FinPartie {
  private vivants = new Set<Siege>();
  private reste: number | null = null;
  private victoire = false;
  finie = false;

  constructor(
    private readonly siege: Siege,
    private readonly monde: Monde,
    private readonly surFin: (victoire: boolean) => void,
  ) {}

  tour(etat: Etat, dt: number): void {
    if (this.reste !== null) return this.attend(dt);
    const moi = joueurDe(etat, this.siege);
    const tombes = etat.joueurs.filter((j) => !j.vivant && this.vivants.has(j.siege)).map((j) => j.siege);
    this.vivants = new Set(etat.joueurs.filter((j) => j.vivant).map((j) => j.siege));
    if (this.finie || (etat.gagnant === null && moi?.vivant !== false)) return;
    this.finie = true;
    this.victoire = etat.gagnant === this.siege;
    const tombe = moi?.vivant === false ? this.siege : (tombes[0] ?? null);
    if (tombe !== null) this.monde.vueLibre = this.monde.devoile = positionQg(tombe);
    this.reste = tombe === null ? 0 : DUREE;
  }

  private attend(dt: number): void {
    if (this.reste === null) return;
    this.reste -= dt;
    if (this.reste > 0) return;
    this.reste = Infinity;
    this.surFin(this.victoire);
  }
}
