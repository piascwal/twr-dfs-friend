/* Traduit le clavier et le joystick tactile en commandes de jeu pour le joueur local. */
import type { Commande, Siege, Vec } from '../simulation/types';
import { directionSol, tourPour } from '../rendu/iso';
import { positionQg } from '../simulation/carte';
import { actionDeTouche, type Action } from './commandes';

/** Renvoie la direction même sans changement, au cas où un message se serait perdu. */
const RAPPEL_DIRECTION = 0.5;

export interface Reactions {
  envoie: (c: Commande) => void;
  quartier: () => void;
  pause: () => void;
  recentre: () => void;
  apercu: (numero: 0 | 1 | 2 | null) => void;
}

const NUMEROS: Partial<Record<Action, 0 | 1 | 2>> = { capacite1: 0, capacite2: 1, ultime: 2 };

export class Controle {
  private readonly appuyees = new Set<Action>();
  private derniere: Vec = { x: 0, y: 0 };
  private depuisEnvoi = 0;
  /** Direction du joystick tactile, prioritaire quand il est tenu. */
  tactile: Vec | null = null;

  private readonly surTouche = (e: KeyboardEvent): void => {
    const action = actionDeTouche(e.code);
    if (!action || e.repeat) {
      if (action) e.preventDefault();
      return;
    }
    e.preventDefault();
    this.appuyees.add(action);
    const numero = NUMEROS[action];
    // la zone s'affiche tant que la touche est enfoncée, la capacité part quand on la relâche
    if (numero !== undefined) this.reactions.apercu(numero);
    if (action === 'quartier') this.reactions.quartier();
    if (action === 'pause') this.reactions.pause();
    if (action === 'recentre') this.reactions.recentre();
    if (action === 'retour') this.reactions.envoie({ type: 'retour', siege: this.siege });
  };

  private readonly surRelache = (e: KeyboardEvent): void => {
    const action = actionDeTouche(e.code);
    if (!action) return;
    const numero = NUMEROS[action];
    if (numero !== undefined && this.appuyees.has(action)) {
      this.reactions.envoie({ type: 'capacite', siege: this.siege, numero });
      this.reactions.apercu(null);
    }
    this.appuyees.delete(action);
  };

  private readonly surPerteFocus = (): void => {
    this.appuyees.clear();
    this.reactions.apercu(null);
  };

  constructor(
    private readonly siege: Siege,
    private readonly reactions: Reactions,
  ) {
    window.addEventListener('keydown', this.surTouche);
    window.addEventListener('keyup', this.surRelache);
    window.addEventListener('blur', this.surPerteFocus);
  }

  private directionClavier(): Vec {
    const a = this.appuyees;
    const x = (a.has('droite') ? 1 : 0) - (a.has('gauche') ? 1 : 0);
    const y = (a.has('bas') ? 1 : 0) - (a.has('haut') ? 1 : 0);
    const l = Math.hypot(x, y) || 1;
    return { x: x / l, y: y / l };
  }

  /** Le joueur fait bouger son héros (clavier ou joystick). */
  get enMouvement(): boolean {
    const d = this.tactile ?? this.directionClavier();
    return Math.hypot(d.x, d.y) > 0.1;
  }

  /** À appeler à chaque image : envoie la direction (sur le sol) si elle a changé. */
  tour(dt: number): void {
    const d = directionSol(this.tactile ?? this.directionClavier(), tourPour(positionQg(this.siege)));
    this.depuisEnvoi += dt;
    const change = Math.abs(d.x - this.derniere.x) > 0.05 || Math.abs(d.y - this.derniere.y) > 0.05;
    if (!change && this.depuisEnvoi < RAPPEL_DIRECTION) return;
    this.derniere = d;
    this.depuisEnvoi = 0;
    this.reactions.envoie({ type: 'deplace', siege: this.siege, x: d.x, y: d.y });
  }

  detache(): void {
    window.removeEventListener('keydown', this.surTouche);
    window.removeEventListener('keyup', this.surRelache);
    window.removeEventListener('blur', this.surPerteFocus);
  }
}
