/* Petits objets de décor : assez nombreux pour habiller la carte, jamais sur un emplacement ni un QG. */
import { describe, expect, it } from 'vitest';
import { placeObjets } from '../src/rendu/objets-decor';
import { SIEGES, distance, positionQg, positionsEmplacements } from '../src/simulation/carte';
import { SOL, solEn } from '../src/simulation/terrain';

describe('objets de décor', () => {
  const objets = placeObjets();

  it('habillent la carte de toutes les ambiances', () => {
    expect(objets.length).toBeGreaterThan(60);
    const ids = new Set(objets.map((o) => o.id));
    for (const id of ['mobilier', 'fleurs', 'rochers', 'bord-de-l-eau', 'fete']) expect(ids).toContain(id);
  });

  it('restent dans l’herbe, loin des emplacements et des QG', () => {
    for (const o of objets) {
      expect([SOL.herbe, SOL.fleurs]).toContain(solEn(o.pos.x, o.pos.y));
      for (const s of SIEGES) {
        expect(distance(o.pos, positionQg(s))).toBeGreaterThan(9);
        for (const e of positionsEmplacements(s)) expect(distance(o.pos, e)).toBeGreaterThan(4);
      }
    }
  });
});
