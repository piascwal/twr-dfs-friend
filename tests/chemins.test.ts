/* Déplacement au clic : contourner, poursuivre, et ne bâtir qu'à sa base. */
import { describe, expect, it } from 'vitest';
import { BASE, PAS } from '../src/donnees/reglages';
import { CAMPS, SIEGES, distance, positionQg, positionTour } from '../src/simulation/carte';
import { creePartie, creeUnite } from '../src/simulation/etat';
import { pas } from '../src/simulation/partie';
import { bloque } from '../src/simulation/terrain';
import type { Commande, Etat, Vec } from '../src/simulation/types';

const partie = (): Etat =>
  creePartie([
    { siege: 0, nom: 'A', heros: 'mat', ia: false },
    { siege: 2, nom: 'B', heros: 'bubu', ia: false },
  ]);

const attends = (etat: Etat, secondes: number, c: Commande[] = []): void => {
  pas(etat, c, PAS);
  for (let t = 0; t < secondes; t += PAS) pas(etat, [], PAS);
};

describe('déplacement au clic', () => {
  it('le héros contourne une tour posée sur sa route', () => {
    const etat = partie();
    const h = etat.heros[0]!;
    const tour = positionTour(0, 1, 0);
    h.pos = { x: tour.x + 10, y: tour.y + 10 };
    attends(etat, 8, [{ type: 'va', siege: 0, x: tour.x - 10, y: tour.y - 10 }]);
    expect(distance(h.pos, { x: tour.x - 10, y: tour.y - 10 })).toBeLessThan(1);
  });

  it('il rejoint chaque camp et chaque quartier depuis sa base', () => {
    const buts: Vec[] = [...CAMPS.map((c) => c.pos), ...SIEGES.slice(1).map((s) => positionTour(s, 1, 0))];
    for (const but of buts) {
      const etat = partie();
      const h = etat.heros[0]!;
      etat.unites = [];
      etat.batiments = etat.batiments.filter((b) => b.siege === 0);
      pas(etat, [{ type: 'va', siege: 0, x: but.x + 3, y: but.y }], PAS);
      for (let i = 0; i < 1200 && h.chemin.length; i++) {
        etat.unites = [];
        pas(etat, [], PAS);
        expect(bloque(h.pos.x, h.pos.y)).toBe(false);
      }
      expect(distance(h.pos, but), JSON.stringify(but)).toBeLessThan(5);
    }
  }, 30_000);

  it('toucher un point inaccessible mène au plus près', () => {
    const etat = partie();
    const h = etat.heros[0]!;
    attends(etat, 20, [{ type: 'va', siege: 0, x: 0, y: 0 }]);
    expect(h.chemin).toHaveLength(0);
    expect(h.pos.x).toBeLessThan(12);
  });

  it('il poursuit l’ennemi désigné jusqu’à le frapper', () => {
    const etat = partie();
    const h = etat.heros[0]!;
    h.pos = { x: 60, y: 22 };
    const proie = creeUnite(etat, 2, 'distance', { x: 78, y: 22 });
    proie.vitesse = 0;
    etat.unites.push(proie);
    attends(etat, 3, [{ type: 'cible', siege: 0, id: proie.id }]);
    expect(proie.pv).toBeLessThan(proie.pvMax);
  });
});

describe('au pied des bâtiments', () => {
  it('un héros collé à un mur, ou pris sous un chantier, repart toujours', () => {
    const etat = partie();
    const h = etat.heros[0]!;
    const siens = etat.batiments.filter((b) => b.siege === 0 && (b.type === 'qg' || b.pos.y < 30));
    for (const b of siens)
      for (let a = 0; a < 6; a += 0.75)
        for (const r of [0.6, 1.4, 2.6]) {
          const de = { x: b.pos.x + Math.cos(a) * r, y: b.pos.y + Math.sin(a) * r };
          h.pos = { ...de };
          h.chemin = [];
          h.direction = { x: 0, y: 0 };
          attends(etat, 0.8, [{ type: 'va', siege: 0, x: b.pos.x + 9, y: b.pos.y + 4 }]);
          expect(Math.hypot(h.pos.x - de.x, h.pos.y - de.y), `${b.type} ${a} ${r}`).toBeGreaterThan(1);
        }
  });
});

describe('construire à la base', () => {
  it('refusé loin de la base ou à terre, accepté une fois rentré', () => {
    const etat = partie();
    const h = etat.heros[0]!;
    const bati = (): number => etat.batiments.filter((b) => b.emplacement >= 0).length;
    const ordre: Commande = { type: 'construit', siege: 0, emplacement: 0, batiment: 'atelier' };
    h.pos = { x: positionQg(0).x + BASE.rayon + 4, y: positionQg(0).y };
    pas(etat, [ordre], PAS);
    expect(bati()).toBe(0);
    attends(etat, 6, [{ type: 'retour', siege: 0 }]);
    pas(etat, [ordre], PAS);
    expect(bati()).toBe(1);
  });
});
