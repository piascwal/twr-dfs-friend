import { describe, expect, it } from 'vitest';
import { MONTEE, PAS } from '../src/donnees/reglages';
import { cibleDeRoute } from '../src/simulation/carte';
import { facteurXp, meneur } from '../src/simulation/difficulte';
import { creePartie, siegesVivants } from '../src/simulation/etat';
import { decisionHeros } from '../src/simulation/ia-heros';
import { pas } from '../src/simulation/partie';
import type { Siege } from '../src/simulation/types';
import { degatsContreBatiments } from '../src/simulation/vagues';

const quatre = (difficulte?: number) =>
  creePartie(
    ([0, 1, 2, 3] as Siege[]).map((siege) => ({ siege, nom: 'J', heros: 'mat', ia: siege !== 0 })),
    1,
    difficulte,
  );

describe('difficulté et rattrapage', () => {
  it('les IA en difficile produisent plus qu’en facile', () => {
    const stocks = [0, 2].map((d) => {
      const etat = quatre(d);
      for (let t = 0; t < 30; t += PAS) pas(etat, [], PAS);
      return etat.joueurs[1]!.stock.argent;
    });
    expect(stocks[1]).toBeGreaterThan(stocks[0]!);
  });

  it('un joueur en retard gagne plus d’XP, et les IA visent celui qui s’envole', () => {
    const etat = quatre();
    etat.joueurs[0]!.niveau = 8;
    expect(meneur(etat)).toBe(0);
    expect(facteurXp(etat, etat.joueurs[0]!)).toBe(1);
    expect(facteurXp(etat, etat.joueurs[2]!)).toBeGreaterThan(1);
    // le héros de l'IA d'en face part sur l'avenue qui mène au meneur
    const ia = etat.heros.find((h) => h.siege === 2)!;
    const [ordre] = decisionHeros(etat, ia);
    expect(ordre?.type).toBe('deplace');
    expect(cibleDeRoute(2, 1, siegesVivants(etat))).toBe(0);
  });

  it('en finale, les dégâts contre les bâtiments montent encore', () => {
    const etat = quatre();
    etat.temps = MONTEE.heureDePointe;
    const pointe = degatsContreBatiments(etat);
    etat.temps = MONTEE.finale + MONTEE.periodeFinale * 3;
    expect(degatsContreBatiments(etat)).toBeGreaterThan(pointe);
  });
});
