import { describe, expect, it } from 'vitest';
import { HEROS, PAS } from '../src/donnees/reglages';
import { inflige } from '../src/simulation/combat';
import { creePartie } from '../src/simulation/etat';
import { pas } from '../src/simulation/partie';

const partie = () =>
  creePartie([
    { siege: 0, nom: 'A', heros: 'mat', ia: false },
    { siege: 2, nom: 'B', heros: 'bubu', ia: false },
  ]);

describe('poses du héros (touché, KO, victoire)', () => {
  it('un héros frappé prend la pose touché, sans couper une attaque en cours', () => {
    const etat = partie();
    const h = etat.heros[0]!;
    inflige(etat, h.id, { degats: 1 }, 2);
    expect(h.pose).toBe('touche');
    h.pose = 'capacite_1';
    inflige(etat, h.id, { degats: 1 }, 2);
    expect(h.pose).toBe('capacite_1');
  });

  it('un héros à terre joue sa pose KO, qui s’efface avant sa réapparition', () => {
    const etat = partie();
    const h = etat.heros[0]!;
    inflige(etat, h.id, { degats: h.pv * 2 }, 2);
    pas(etat, [], PAS);
    expect(h.reapparition).toBeGreaterThan(HEROS.dureeKo);
    expect(h.pose).toBe('ko');
    for (let t = 0; t <= HEROS.dureeKo + PAS; t += PAS) pas(etat, [], PAS);
    expect(h.pose).toBeNull();
    expect(h.reapparition).toBeGreaterThan(0);
  });

  it('le héros du gagnant fête la victoire', () => {
    const etat = partie();
    etat.joueurs[1]!.vivant = false;
    pas(etat, [], PAS);
    expect(etat.gagnant).toBe(0);
    expect(etat.heros[0]!.pose).toBe('victoire');
  });
});
