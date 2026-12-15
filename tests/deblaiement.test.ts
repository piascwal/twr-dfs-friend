import { describe, expect, it } from 'vitest';
import { PAS, RUINES } from '../src/donnees/reglages';
import { construit, emplacementDispo } from '../src/simulation/economie';
import { batimentSur, creePartie } from '../src/simulation/etat';
import { decideIA } from '../src/simulation/ia';
import { pas } from '../src/simulation/partie';
import type { Etat } from '../src/simulation/types';

const partie = (): Etat => {
  const etat = creePartie([
    { siege: 0, nom: 'A', heros: 'mat', ia: false },
    { siege: 2, nom: 'B', heros: 'bubu', ia: true },
  ]);
  for (const j of etat.joueurs) j.stock = { materiaux: 9999, argent: 9999, reputation: 99 };
  return etat;
};

const abat = (etat: Etat, siege: 0 | 2, emplacement: number): void => {
  const b = batimentSur(etat, siege, emplacement);
  if (b) b.pv = 0;
  pas(etat, [], PAS);
};

describe('déblaiement des gravats', () => {
  it('un emplacement dont le bâtiment tombe reste inconstructible le temps du déblaiement', () => {
    const etat = partie();
    construit(etat, 0, 0, 'atelier');
    abat(etat, 0, 0);
    expect(batimentSur(etat, 0, 0)).toBeUndefined();
    construit(etat, 0, 0, 'atelier');
    expect(batimentSur(etat, 0, 0)).toBeUndefined();
    for (let t = 0; t < RUINES.deblaiement; t += PAS) pas(etat, [], PAS);
    expect(emplacementDispo(etat, 0, 0)).toBe(true);
    construit(etat, 0, 0, 'atelier');
    expect(batimentSur(etat, 0, 0)?.type).toBe('atelier');
  });
  it("l'IA ne reconstruit pas tout de suite sur des gravats", () => {
    const etat = partie();
    construit(etat, 2, 0, 'atelier');
    abat(etat, 2, 0);
    for (let t = 0; t < RUINES.deblaiement / 2; t += PAS) pas(etat, decideIA(etat, 2), PAS);
    expect(batimentSur(etat, 2, 0)).toBeUndefined();
  });
});
