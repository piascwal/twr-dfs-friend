import { describe, expect, it } from 'vitest';
import { INTERVALLE_VAGUE, PAS, PREMIERE_VAGUE } from '../src/donnees/reglages';
import { cheminRoute, cibleDeRoute } from '../src/simulation/carte';
import { construit } from '../src/simulation/economie';
import { creePartie, type JoueurPartie } from '../src/simulation/etat';
import { decideIA } from '../src/simulation/ia';
import { pas } from '../src/simulation/partie';
import type { Commande, Etat } from '../src/simulation/types';

const DEUX: JoueurPartie[] = [
  { siege: 0, nom: 'A', heros: 'mat', ia: false },
  { siege: 2, nom: 'B', heros: 'bubu', ia: true },
];

function joue(etat: Etat, secondes: number, commandes: (e: Etat) => Commande[] = () => []): void {
  for (let t = 0; t < secondes && etat.gagnant === null; t += PAS) pas(etat, commandes(etat), PAS);
}

describe('carte', () => {
  it('les trois routes mènent au QG adverse en face', () => {
    expect(cibleDeRoute(0, 0, [0, 2])).toBe(2);
    expect(cibleDeRoute(0, 1, [0, 2])).toBe(2);
    expect(cheminRoute(0, 0, 2)).toHaveLength(2);
    expect(cheminRoute(0, 1, 2)).toHaveLength(2);
  });
  it('à quatre, les bords visent les voisins', () => {
    expect(cibleDeRoute(0, 0, [0, 1, 2, 3])).toBe(1);
    expect(cibleDeRoute(0, 2, [0, 1, 2, 3])).toBe(3);
  });
});

describe('économie', () => {
  it('construire coûte et occupe l’emplacement', () => {
    const etat = creePartie(DEUX);
    const avant = etat.joueurs[0]!.stock.matos;
    expect(construit(etat, 0, 0, 'foodtruck')).toBe(true);
    expect(etat.joueurs[0]!.stock.matos).toBeLessThan(avant);
    expect(construit(etat, 0, 0, 'skateshop')).toBe(false);
  });
  it('un food-truck produit des pizzas', () => {
    const etat = creePartie(DEUX);
    construit(etat, 0, 0, 'foodtruck');
    const avant = etat.joueurs[0]!.stock.pizza;
    joue(etat, 5);
    expect(etat.joueurs[0]!.stock.pizza).toBeGreaterThan(avant + 10);
  });
});

describe('vagues', () => {
  it('le QG envoie des fêtards à la première vague', () => {
    const etat = creePartie(DEUX);
    joue(etat, PREMIERE_VAGUE + 0.5);
    expect(etat.fetards.length).toBeGreaterThanOrEqual(4);
  });
});

describe('partie complète', () => {
  it('deux IA finissent par faire tomber un QG', () => {
    const etat = creePartie(DEUX.map((j) => ({ ...j, ia: true })));
    joue(etat, INTERVALLE_VAGUE * 60, (e) => [...decideIA(e, 0), ...decideIA(e, 2)]);
    expect(etat.batiments.length).toBeGreaterThan(2);
    expect(etat.temps).toBeGreaterThan(60);
  });
});
