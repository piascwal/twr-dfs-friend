import { describe, expect, it } from 'vitest';
import { CAMPS_SORTES, FONTAINES } from '../src/donnees/creatures';
import { TOURS } from '../src/donnees/reglages';
import { cabaneCamp, CAMPS, distance, distanceSegment, positionQg, troncons } from '../src/simulation/carte';
import { creePartie } from '../src/simulation/etat';
import { LIEUX_FONTAINES } from '../src/simulation/lieux';
import { agitNeutres } from '../src/simulation/neutres';
import { solidesFixes } from './outils-monde';

const duel = () =>
  creePartie([
    { siege: 0, nom: 'A', heros: 'mat', ia: false },
    { siege: 2, nom: 'B', heros: 'bubu', ia: false },
  ]);

describe('monde vivant', () => {
  it('chaque base a deux meutes et deux fontaines à la même distance', () => {
    for (const lieux of [CAMPS.filter((c) => c.sorte === 'meute').map((c) => c.pos), LIEUX_FONTAINES]) {
      const proches = ([0, 1, 2, 3] as const).map((s) =>
        lieux.map((p) => Math.round(distance(p, positionQg(s)))).sort((a, b) => a - b),
      );
      expect(proches[0]![0]).toBe(proches[0]![1]);
      for (const p of proches) expect(p.slice(0, 2)).toEqual(proches[0]!.slice(0, 2));
    }
  });

  it('les tanières et les fontaines ne gênent ni les avenues ni les autres lieux', () => {
    const lieux = [...CAMPS.map((c) => cabaneCamp(c.pos)), ...LIEUX_FONTAINES];
    for (const p of lieux) {
      for (const [a, b] of troncons()) expect(distanceSegment(p, a, b)).toBeGreaterThan(3.5);
      for (const q of solidesFixes())
        if (distance(p, q) > 0.1) expect(distance(p, q), JSON.stringify([p, q])).toBeGreaterThan(4);
    }
  });

  it('les camps sont peuplés dès le début, chacun selon sa sorte', () => {
    const etat = duel();
    for (const c of etat.camps)
      expect(etat.unites.filter((u) => u.campNeutre === c.id).map((u) => u.genre)).toEqual([
        ...CAMPS_SORTES[c.sorte].bande,
      ]);
  });

  it('chaque avenue est gardée par deux tours, la plus faible devant', () => {
    const tours = duel().batiments.filter((b) => b.siege === 0 && b.type === 'tour');
    expect(tours).toHaveLength(3 * TOURS.distances.length);
    const [avancee, gardienne] = [tours.find((t) => t.rang === 0)!, tours.find((t) => t.rang === 1)!];
    expect(distance(avancee.pos, positionQg(0))).toBeGreaterThan(distance(gardienne.pos, positionQg(0)));
    expect(avancee.pvMax).toBeLessThan(gardienne.pvMax);
  });

  it('une fontaine soigne, se vide, puis coule de nouveau', () => {
    const etat = duel();
    const h = etat.heros[0]!;
    const f = etat.fontaines[0]!;
    h.pos = { x: f.pos.x + 2, y: f.pos.y };
    h.pv = 1;
    for (let t = 0; t < FONTAINES.reserve + 0.5; t += 0.1) agitNeutres(etat, 0.1);
    expect(h.pv / h.pvMax).toBeGreaterThan(0.6);
    expect(f.retour).toBeGreaterThan(0);
    const pv = h.pv;
    agitNeutres(etat, 1);
    expect(h.pv).toBe(pv);
    for (let t = 0; t < FONTAINES.remplissage; t++) agitNeutres(etat, 1);
    expect(h.pv).toBeGreaterThan(pv);
  });
});
