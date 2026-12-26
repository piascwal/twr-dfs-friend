/* La caméra 3D : chaque joueur voit sa base à gauche, et l'écran, le sol et la minicarte se correspondent. */
import { describe, expect, it } from 'vitest';
import { CameraJeu } from '../src/monde/camera';
import { SIEGES, positionQg } from '../src/simulation/carte';

describe.each([...SIEGES])('caméra du siège %i', (siege) => {
  const cam = new CameraJeu(siege);
  cam.taille(1280, 720);
  const p = { x: 70, y: 95 };
  cam.suit({ x: 66, y: 90 }, 0);

  it('montre sa citadelle à gauche de la minicarte', () => {
    const moi = cam.surMinicarte(positionQg(siege));
    for (const s of SIEGES) expect(moi.x).toBeLessThanOrEqual(cam.surMinicarte(positionQg(s)).x + 1e-9);
  });

  it('retrouve le point du sol sous le doigt', () => {
    const e = cam.versEcran(p);
    const s = cam.versSol(e.x, e.y);
    expect(s.x).toBeCloseTo(p.x, 3);
    expect(s.y).toBeCloseTo(p.y, 3);
  });

  it('retrouve le point touché sur la minicarte', () => {
    const e = cam.surMinicarte(p);
    const s = cam.depuisMinicarte(e.x, e.y);
    expect(s.x).toBeCloseTo(p.x, 6);
    expect(s.y).toBeCloseTo(p.y, 6);
  });
});
