/* Vue isométrique tournée : chaque joueur voit son QG dans le coin gauche, et l'écran se retrouve. */
import { describe, expect, it } from 'vitest';
import { directionSol, tourPour, tourne, versEcran, versSol, type Camera } from '../src/rendu/iso';
import { positionQg } from '../src/simulation/carte';

describe('vue tournée', () => {
  it.each([0, 1, 2, 3] as const)('le QG du siège %i est dans le coin gauche', (siege) => {
    const q = tourne(positionQg(siege), tourPour(positionQg(siege)));
    for (const autre of [0, 1, 2, 3] as const) {
      const r = tourne(positionQg(autre), tourPour(positionQg(siege)));
      expect(q.x - q.y).toBeLessThanOrEqual(r.x - r.y);
    }
  });

  it.each([0, 1, 2, 3] as const)('versSol défait versEcran (quart de tour %i)', (tour) => {
    const cam: Camera = { centre: { x: 40, y: 70 }, echelle: 20, largeur: 800, hauteur: 400, tour };
    const p = { x: 33, y: 81 };
    const e = versEcran(cam, p);
    const s = versSol(cam, e.x, e.y);
    expect(s.x).toBeCloseTo(p.x);
    expect(s.y).toBeCloseTo(p.y);
  });

  it.each([0, 1, 2, 3] as const)('pousser à droite déplace vers la droite de l’écran (%i)', (tour) => {
    const cam: Camera = { centre: { x: 60, y: 60 }, echelle: 20, largeur: 800, hauteur: 400, tour };
    const d = directionSol({ x: 1, y: 0 }, tour);
    const a = versEcran(cam, cam.centre);
    const b = versEcran(cam, { x: 60 + d.x, y: 60 + d.y });
    expect(b.x - a.x).toBeGreaterThan(0);
    expect(Math.abs(b.y - a.y)).toBeLessThan(1e-6);
  });
});
