/* Traduit le clavier en actions pour le joueur local. Une capacité montre sa zone tant que sa touche est
   enfoncée, et part quand on la relâche. */
import { actionDeTouche, type Action } from './commandes';

export type Numero = 0 | 1 | 2;

export interface Reactions {
  capacite: (numero: Numero) => void;
  apercu: (numero: Numero | null) => void;
  /** Toutes les autres actions du clavier. */
  action: (a: Action) => void;
}

const NUMEROS: Partial<Record<Action, Numero>> = { capacite1: 0, capacite2: 1, ultime: 2 };

export class Controle {
  private tenue: Numero | null = null;

  private readonly surTouche = (e: KeyboardEvent): void => {
    const action = actionDeTouche(e.code);
    if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (e.repeat) return;
    const numero = NUMEROS[action];
    if (numero === undefined) return this.reactions.action(action);
    this.tenue = numero;
    this.reactions.apercu(numero);
  };

  private readonly surRelache = (e: KeyboardEvent): void => {
    const action = actionDeTouche(e.code);
    const numero = action ? NUMEROS[action] : undefined;
    if (numero === undefined || this.tenue !== numero) return;
    this.surPerteFocus();
    this.reactions.capacite(numero);
  };

  private readonly surPerteFocus = (): void => {
    this.tenue = null;
    this.reactions.apercu(null);
  };

  constructor(private readonly reactions: Reactions) {
    window.addEventListener('keydown', this.surTouche);
    window.addEventListener('keyup', this.surRelache);
    window.addEventListener('blur', this.surPerteFocus);
  }

  detache(): void {
    window.removeEventListener('keydown', this.surTouche);
    window.removeEventListener('keyup', this.surRelache);
    window.removeEventListener('blur', this.surPerteFocus);
  }
}
