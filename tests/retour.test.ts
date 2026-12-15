import { describe, expect, it } from 'vitest';
import { PAS } from '../src/donnees/reglages';
import { distance, positionQg } from '../src/simulation/carte';
import { creePartie } from '../src/simulation/etat';
import { pas } from '../src/simulation/partie';

const partie = () =>
  creePartie([
    { siege: 0, nom: 'A', heros: 'mat', ia: false },
    { siege: 2, nom: 'B', heros: 'bubu', ia: false },
  ]);

describe('retour au QG', () => {
  it('le héros rentre à pied, sans se téléporter, et s’arrête devant son QG', () => {
    const etat = partie();
    const h = etat.heros[0]!;
    h.pos = { x: 40, y: 40 };
    const depart = distance(h.pos, positionQg(0));
    pas(etat, [{ type: 'retour', siege: 0 }], PAS);
    expect(h.rentre).toBe(true);
    expect(distance(h.pos, positionQg(0))).toBeGreaterThan(depart - 1);
    for (let i = 0; i < 60 * 60 && h.rentre; i++) pas(etat, [], PAS);
    expect(h.rentre).toBe(false);
    expect(distance(h.pos, positionQg(0))).toBeLessThan(7);
  });

  it('se diriger soi-même interrompt le retour', () => {
    const etat = partie();
    const h = etat.heros[0]!;
    h.pos = { x: 40, y: 40 };
    pas(etat, [{ type: 'retour', siege: 0 }], PAS);
    pas(etat, [{ type: 'deplace', siege: 0, x: 0, y: 0 }], PAS);
    expect(h.rentre).toBe(true);
    pas(etat, [{ type: 'deplace', siege: 0, x: 1, y: 0 }], PAS);
    expect(h.rentre).toBe(false);
  });
});
