/* Le village sert le héros : avantages des bâtiments, amélioration à distance, maisons bien placées. */
import { describe, expect, it } from 'vitest';
import { AVANTAGES } from '../src/donnees/avantages';
import { CONSTRUCTIBLES } from '../src/donnees/batiments';
import { AGE_MAX, TALENTS } from '../src/donnees/progression';
import {
  CENTRE,
  distance,
  distanceSegment,
  positionQg,
  positionsEmplacements,
  SIEGES,
  troncons,
} from '../src/simulation/carte';
import { ameliore, construit } from '../src/simulation/economie';
import { creePartie } from '../src/simulation/etat';
import { statsHeros } from '../src/simulation/progression';
import { bloque, DEMI_ROUTE } from '../src/simulation/terrain';
import type { Etat } from '../src/simulation/types';
import { maisonsDe, RAYON_MAISON } from '../src/simulation/village';
import { ICONES_TALENTS } from '../src/ui/icones-talents';

function partie(): Etat {
  const etat = creePartie([
    { siege: 0, nom: 'A', heros: 'mat', ia: false },
    { siege: 2, nom: 'B', heros: 'bubu', ia: true },
  ]);
  etat.joueurs[0]!.stock = { materiaux: 99999, argent: 99999, reputation: 0 };
  return etat;
}

describe('le village sert le héros', () => {
  it('chaque bâtiment à construire apporte quelque chose au héros', () => {
    for (const t of CONSTRUCTIBLES) expect(AVANTAGES[t]?.parNiveau, t).toBeGreaterThan(0);
  });

  it('seul le meilleur bâtiment de chaque sorte compte, et le perdre retire l’avantage', () => {
    const etat = partie();
    const h = etat.heros[0]!;
    const { degats } = statsHeros(etat, h);
    construit(etat, 0, 0, 'atelier');
    expect(statsHeros(etat, h).degats).toBeCloseTo(degats * 1.04);
    construit(etat, 0, 1, 'atelier');
    expect(statsHeros(etat, h).degats).toBeCloseTo(degats * 1.04);
    ameliore(etat, 0, 1);
    expect(statsHeros(etat, h).degats).toBeCloseTo(degats * 1.08);
    etat.batiments = etat.batiments.filter((b) => b.type !== 'atelier');
    expect(statsHeros(etat, h).degats).toBeCloseTo(degats);
  });

  it('on améliore de loin, mais on ne construit qu’à la base', () => {
    const etat = partie();
    construit(etat, 0, 0, 'caserne');
    etat.heros[0]!.pos = { ...CENTRE };
    const { pvMax } = etat.heros[0]!;
    construit(etat, 0, 1, 'atelier');
    ameliore(etat, 0, 0);
    expect(etat.batiments.filter((b) => b.siege === 0 && b.emplacement >= 0).map((b) => b.niveau)).toEqual([
      2,
    ]);
    expect(etat.heros[0]!.pvMax).toBeGreaterThan(pvMax);
  });
});

describe('les maisons', () => {
  it('il y en a plus à chaque âge, sans gêner avenues, emplacements ni citadelle', () => {
    const j = partie().joueurs[0]!;
    const nombre = [1, 2, 3, 4].map((age) => maisonsDe({ ...j, age }).length);
    expect(nombre).toEqual([0, 4, 8, 12]);
    for (const siege of SIEGES)
      for (const p of maisonsDe({ ...j, siege, age: AGE_MAX })) {
        const ou = `${siege} ${p.x},${p.y}`;
        expect(bloque(p.x, p.y), ou).toBe(false);
        expect(distance(p, positionQg(siege)), ou).toBeGreaterThan(8);
        for (const e of positionsEmplacements(siege)) expect(distance(p, e), ou).toBeGreaterThan(5.5);
        for (const [a, b] of troncons())
          expect(distanceSegment(p, a, b), ou).toBeGreaterThan(DEMI_ROUTE + RAYON_MAISON);
      }
  });
});

describe('les talents', () => {
  it('ont chacun leur icône', () => {
    const icones = TALENTS.flat().map((t) => t.icone);
    expect(new Set(icones).size).toBe(icones.length);
    for (const i of icones) expect(ICONES_TALENTS[i], i).toBeTruthy();
  });
});
