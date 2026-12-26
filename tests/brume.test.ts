/* La brume : on voit autour de sa citadelle, pas chez l'adversaire, et ce qui a été vu reste exploré. */
import { describe, expect, it } from 'vitest';
import { Brume } from '../src/monde/brume';
import { positionQg } from '../src/simulation/carte';
import { creePartie } from '../src/simulation/etat';

describe('brume', () => {
  const etat = creePartie([
    { siege: 0, nom: 'A', heros: 'lolo', ia: false },
    { siege: 2, nom: 'B', heros: 'mat', ia: true },
  ]);
  const brume = new Brume();
  brume.tour(etat, 0, null, 1);

  it('cache la base adverse', () => {
    expect(brume.estVisible(positionQg(0))).toBe(true);
    expect(brume.estVisible(positionQg(2))).toBe(false);
    expect(brume.estExplore(positionQg(2))).toBe(false);
  });

  it('se souvient de ce que le héros a vu', () => {
    const loin = { x: 84, y: 84 };
    const h = etat.heros.find((x) => x.siege === 0)!;
    const depart = h.pos;
    h.pos = loin;
    brume.tour(etat, 0, null, 1);
    expect(brume.estVisible(loin)).toBe(true);
    h.pos = depart;
    brume.tour(etat, 0, null, 1);
    expect(brume.estVisible(loin)).toBe(false);
    expect(brume.estExplore(loin)).toBe(true);
  });
});
