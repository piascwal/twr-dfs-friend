import { describe, expect, it } from 'vitest';
import { PAS, VAGUES } from '../src/donnees/reglages';
import {
  cheminRoute,
  cibleDeRoute,
  positionQg,
  positionTour,
  positionsEmplacements,
} from '../src/simulation/carte';
import { avanceAge, construit, recherche } from '../src/simulation/economie';
import { creePartie, type JoueurPartie } from '../src/simulation/etat';
import { decideIA } from '../src/simulation/ia';
import { pas } from '../src/simulation/partie';
import { gagneXp, placePoint, xpPourNiveau } from '../src/simulation/progression';
import { bloque } from '../src/simulation/terrain';
import type { Commande, Etat } from '../src/simulation/types';

const DEUX: JoueurPartie[] = [
  { siege: 0, nom: 'A', heros: 'mat', ia: false },
  { siege: 2, nom: 'B', heros: 'bubu', ia: true },
];

function joue(etat: Etat, secondes: number, commandes: (e: Etat) => Commande[] = () => []): void {
  for (let t = 0; t < secondes && etat.gagnant === null; t += PAS) pas(etat, commandes(etat), PAS);
}

const riche = (etat: Etat): void => {
  etat.joueurs[0]!.stock = { materiaux: 99999, argent: 99999, reputation: 9999 };
};

describe('carte', () => {
  it('les avenues mènent au QG adverse, les bords visent les voisins à quatre', () => {
    expect(cibleDeRoute(0, 1, [0, 2])).toBe(2);
    expect(cheminRoute(0, 0, 2)).toHaveLength(2);
    expect(cibleDeRoute(0, 0, [0, 1, 2, 3])).toBe(1);
    expect(cibleDeRoute(0, 2, [0, 1, 2, 3])).toBe(3);
  });
  it('QG, emplacements et tours ne sont jamais dans le relief', () => {
    for (const s of [0, 1, 2, 3] as const) {
      const points = [
        positionQg(s),
        ...positionsEmplacements(s),
        ...[0, 1, 2].flatMap((r) => [positionTour(s, r, 0), positionTour(s, r, 1)]),
      ];
      for (const p of points) expect(bloque(p.x, p.y), `${s} ${p.x},${p.y}`).toBe(false);
    }
  });
});

describe('quartier', () => {
  it('construire coûte et occupe l’emplacement ; le stand de tir attend l’âge 2', () => {
    const etat = creePartie(DEUX);
    const avant = etat.joueurs[0]!.stock.materiaux;
    construit(etat, 0, 0, 'atelier');
    expect(etat.joueurs[0]!.stock.materiaux).toBeLessThan(avant);
    riche(etat);
    construit(etat, 0, 0, 'commerce');
    construit(etat, 0, 1, 'stand-de-tir');
    expect(etat.batiments.filter((b) => b.siege === 0 && b.emplacement >= 0)).toHaveLength(1);
    avanceAge(etat, 0);
    construit(etat, 0, 1, 'stand-de-tir');
    expect(etat.joueurs[0]!.age).toBe(2);
    expect(etat.batiments.some((b) => b.type === 'stand-de-tir')).toBe(true);
  });
  it('trois points de niveau placés sur le QG font passer l’âge, sans ressources', () => {
    const etat = creePartie(DEUX);
    const j = etat.joueurs[0]!;
    j.stock = { materiaux: 0, argent: 0, reputation: 0 };
    j.points = 3;
    placePoint(etat, 0, 'qg');
    placePoint(etat, 0, 'qg');
    expect(j.age).toBe(1);
    placePoint(etat, 0, 'qg');
    expect(j.age).toBe(2);
    expect(j.points).toBe(0);
    placePoint(etat, 0, 'qg');
    expect(j.pointsQg).toBe(0);
  });
  it('une recherche est exclusive : l’autre choix de la paire est perdu', () => {
    const etat = creePartie(DEUX);
    riche(etat);
    avanceAge(etat, 0);
    construit(etat, 0, 0, 'laboratoire');
    recherche(etat, 0, 0, 1);
    recherche(etat, 0, 0, 0);
    expect(etat.joueurs[0]!.recherches[0]).toBe(1);
  });
});

describe('héros', () => {
  it('l’XP donne des points ; un point sur le héros le renforce et ouvre un talent au niveau 2', () => {
    const etat = creePartie(DEUX);
    const h = etat.heros[0]!;
    const j = etat.joueurs[0]!;
    const pv = h.pvMax;
    gagneXp(etat, 0, xpPourNiveau(1) + xpPourNiveau(2));
    expect(j.niveau).toBe(3);
    expect(j.points).toBe(2);
    expect(h.niveau).toBe(1);
    placePoint(etat, 0, 'heros');
    expect(h.niveau).toBe(2);
    expect(h.pvMax).toBeGreaterThan(pv);
    expect(h.talents).toContain(-1);
    expect(j.points).toBe(1);
  });
});

describe('vagues', () => {
  it('chaque avenue reçoit des recrues à la première vague', () => {
    const etat = creePartie(DEUX);
    joue(etat, VAGUES.premiere + 0.5);
    const routes = new Set(etat.unites.filter((u) => u.camp === 0).map((u) => u.route));
    expect(routes.size).toBe(3);
  });
});

describe('partie complète', () => {
  it('deux IA finissent la partie en moins de 30 minutes', () => {
    const etat = creePartie(DEUX.map((j) => ({ ...j, ia: true })));
    let horloge = 0;
    joue(etat, 30 * 60, (e) => {
      horloge -= PAS;
      if (horloge > 0) return [];
      horloge = 0.25;
      return [...decideIA(e, 0), ...decideIA(e, 2)];
    });
    expect(etat.gagnant).not.toBeNull();
  }, 60_000);
});

describe('héros et bâtiments', () => {
  it('un héros sur lequel on bâtit peut toujours en sortir', () => {
    const etat = creePartie(DEUX, 1);
    riche(etat);
    const h = etat.heros.find((x) => x.siege === 0)!;
    const ici = positionsEmplacements(0)[4]!;
    h.pos = { ...ici };
    construit(etat, 0, 4, 'atelier');
    expect(etat.batiments.some((b) => b.siege === 0 && b.emplacement === 4)).toBe(true);
    joue(etat, 2, () => [{ type: 'deplace', siege: 0, x: 1, y: 0 }]);
    expect(Math.hypot(h.pos.x - ici.x, h.pos.y - ici.y)).toBeGreaterThan(3);
  });
});
