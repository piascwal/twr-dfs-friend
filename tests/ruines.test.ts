/* Gravats des tours : une tour retirée de l'état reste affichée en ruine jusqu'à la partie suivante. */
import { describe, expect, it } from 'vitest';
import { ruinesDe } from '../src/rendu/ruines';
import { creePartie, type JoueurPartie } from '../src/simulation/etat';

const joueurs: JoueurPartie[] = [
  { siege: 0, nom: 'A', heros: 'lolo', ia: false },
  { siege: 2, nom: 'B', heros: 'mat', ia: true },
];

describe('ruines des tours', () => {
  it('garde la tour tombée à sa place, puis repart à zéro', () => {
    const etat = creePartie(joueurs);
    expect(ruinesDe(etat)).toHaveLength(0);
    const tour = etat.batiments.find((b) => b.type === 'tour');
    expect(tour).toBeDefined();
    etat.batiments = etat.batiments.filter((b) => b !== tour);
    etat.temps += 1;
    const ruines = ruinesDe(etat);
    expect(ruines).toHaveLength(1);
    expect(ruines[0]?.pos).toEqual(tour?.pos);
    expect(ruinesDe(creePartie(joueurs))).toHaveLength(0);
  });
});
