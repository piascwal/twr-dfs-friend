import { describe, expect, it } from 'vitest';
import { PAS } from '../src/donnees/reglages';
import { creePartie } from '../src/simulation/etat';
import { pas } from '../src/simulation/partie';
import { placePoint } from '../src/simulation/progression';

describe('montée de niveau', () => {
  it("l'aura suit le héros qui marche", () => {
    const etat = creePartie([{ siege: 0, nom: 'A', heros: 'mat', ia: false }]);
    const h = etat.heros[0]!;
    etat.joueurs[0]!.points = 1;
    placePoint(etat, 0, 'heros');
    const aura = etat.eclats.find((e) => e.genre === 'niveau');
    expect(aura?.suit).toBe(h.id);
    h.pos = { x: h.pos.x + 3, y: h.pos.y + 1 };
    pas(etat, [], PAS);
    expect(aura?.pos).toEqual(h.pos);
  });
});
