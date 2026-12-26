import { describe, expect, it } from 'vitest';
import { TAILLE_CARTE } from '../src/donnees/reglages';
import { CameraJeu } from '../src/monde/camera';
import { COTE_TUILE, tuilesDe } from '../src/monde/plan';
import { aPlat, auSol, axesDe } from '../src/monde/projection';
import { positionQg, SIEGES } from '../src/simulation/carte';

describe('carte peinte', () => {
  it('un point du sol retrouve sa place après un aller-retour par l’écran', () => {
    for (const siege of SIEGES)
      for (const p of [
        { x: 3, y: 9 },
        { x: 84, y: 84 },
        { x: 150, y: 20 },
      ]) {
        const axes = axesDe(siege);
        const q = auSol(axes, aPlat(axes, p, 1.5), 1.5);
        expect(q.x).toBeCloseTo(p.x);
        expect(q.y).toBeCloseTo(p.y);
      }
  });

  it('chaque joueur voit sa base à gauche', () => {
    for (const siege of SIEGES) expect(aPlat(axesDe(siege), positionQg(siege)).x).toBeLessThan(-40);
  });

  it('les tuiles peintes couvrent toute la carte, dans les quatre vues', () => {
    for (const siege of SIEGES) {
      const { axes } = new CameraJeu(siege);
      const cles = new Set(tuilesDe(axes).map((t) => `${t.x},${t.y}`));
      for (let x = 0; x <= TAILLE_CARTE; x += 4)
        for (let y = 0; y <= TAILLE_CARTE; y += 4) {
          const p = aPlat(axes, { x, y });
          expect(cles.has(`${Math.floor(p.x / COTE_TUILE)},${Math.floor(p.y / COTE_TUILE)}`)).toBe(true);
        }
    }
  });
});
