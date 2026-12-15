/* Une session fait vivre une partie pour l'écran : en solo (ou chez l'hôte) elle calcule la simulation
   à pas fixes ; chez un invité elle reçoit l'état de l'hôte. Le reste du jeu ne voit pas la différence. */
import { PAS } from '../donnees/reglages';
import { creePartie, type JoueurPartie } from '../simulation/etat';
import { reglageDifficulte } from '../simulation/difficulte';
import { decideIA } from '../simulation/ia';
import { pas } from '../simulation/partie';
import type { Annonce, Commande, Etat, Siege, Son } from '../simulation/types';

/** Au-delà, on rattrape au plus ce nombre de pas par image (appareil lent). */
const PAS_MAX_PAR_IMAGE = 5;

export interface Session {
  readonly siege: Siege;
  etat(): Etat;
  envoie(c: Commande): void;
  /** Avance le temps de l'écran ; renvoie les sons à jouer. */
  avance(dt: number): Son[];
  /** Annonces arrivées depuis le dernier appel. */
  annonces(): Annonce[];
  /** Le jeu solo se met en pause ; une partie en réseau continue pour les autres. */
  readonly enPause: boolean;
  pause(oui: boolean): void;
  quitte(): void;
}

/** Simulation calculée sur cet appareil (solo, ou hôte d'une partie en réseau). */
export class SessionLocale implements Session {
  protected readonly partie: Etat;
  private attente: Commande[] = [];
  private reste = 0;
  private horlogeIA = 0;
  private annoncesLocales: Annonce[] = [];
  enPause = false;

  constructor(
    readonly siege: Siege,
    joueurs: readonly JoueurPartie[],
    private readonly pausable = true,
    difficulte?: number,
  ) {
    this.partie = creePartie(joueurs, Math.floor(Math.random() * 1e9), difficulte);
  }

  etat(): Etat {
    return this.partie;
  }

  envoie(c: Commande): void {
    this.attente.push(c);
  }

  pause(oui: boolean): void {
    this.enPause = oui && this.pausable;
  }

  private commandesIA(): Commande[] {
    this.horlogeIA -= PAS;
    if (this.horlogeIA > 0) return [];
    this.horlogeIA = reglageDifficulte(this.partie).periodeIA;
    return this.partie.joueurs.filter((j) => j.ia).flatMap((j) => decideIA(this.partie, j.siege));
  }

  avance(dt: number): Son[] {
    if (this.enPause) return [];
    this.reste = Math.min(this.reste + dt, PAS * PAS_MAX_PAR_IMAGE);
    const sons: Son[] = [];
    while (this.reste >= PAS) {
      this.reste -= PAS;
      const commandes = [...this.attente, ...this.commandesIA()];
      this.attente = [];
      pas(this.partie, commandes, PAS);
      sons.push(...this.partie.sons);
      this.annoncesLocales.push(...this.partie.annonces);
      this.apresPas();
    }
    return sons;
  }

  annonces(): Annonce[] {
    const a = this.annoncesLocales;
    this.annoncesLocales = [];
    return a;
  }

  /** Point d'extension pour l'hôte réseau (envoi des instantanés). */
  protected apresPas(): void {}

  quitte(): void {}
}
