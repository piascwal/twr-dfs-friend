import { describe, expect, it } from 'vitest';
import { PAS, RETOUR } from '../src/donnees/reglages';
import { distance, positionQg } from '../src/simulation/carte';
import { creePartie } from '../src/simulation/etat';
import { inflige } from '../src/simulation/combat';
import { pas } from '../src/simulation/partie';

const partie = () =>
  creePartie([
    { siege: 0, nom: 'A', heros: 'mat', ia: false },
    { siege: 2, nom: 'B', heros: 'bubu', ia: false },
  ]);

describe('retour au QG', () => {
  it('ramène le héros tout de suite hors combat, puis se recharge', () => {
    const etat = partie();
    const h = etat.heros[0]!;
    h.pos = { x: 60, y: 40 };
    pas(etat, [{ type: 'retour', siege: 0 }], PAS);
    expect(distance(h.pos, positionQg(0))).toBeLessThan(7);
    expect(h.rechargeRetour).toBeGreaterThan(RETOUR.recharge - 1);
  });

  it('refuse juste après un coup reçu', () => {
    const etat = partie();
    const h = etat.heros[0]!;
    h.pos = { x: 60, y: 40 };
    inflige(etat, h.id, { degats: 10 }, 2);
    pas(etat, [{ type: 'retour', siege: 0 }], PAS);
    expect(h.pos.x).toBeCloseTo(60, 0);
    expect(etat.annonces.some((a) => a.texte.includes('combat'))).toBe(true);
  });
});
