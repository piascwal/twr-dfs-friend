import { describe, expect, it } from 'vitest';
import { cabaneCamp, CAMPS, distance, RAYON_CABANE } from '../src/simulation/carte';
import { creePartie } from '../src/simulation/etat';
import { avanceLibre } from '../src/simulation/marche';
import { bloque } from '../src/simulation/terrain';

describe('cabanes des camps', () => {
  it('sont posées hors du relief', () => {
    for (const c of CAMPS) {
      const p = cabaneCamp(c.pos);
      expect(bloque(p.x, p.y)).toBe(false);
    }
  });

  it('bloquent le passage du héros', () => {
    const etat = creePartie([{ siege: 0, nom: 'A', heros: 'lolo', ia: false }]);
    const cabane = cabaneCamp(CAMPS[0]!.pos);
    let pos = { x: cabane.x - 5, y: cabane.y };
    for (let i = 0; i < 40; i++) pos = avanceLibre(etat, pos, 0.2, 0);
    expect(distance(pos, cabane)).toBeGreaterThanOrEqual(RAYON_CABANE - 0.2);
  });
});
