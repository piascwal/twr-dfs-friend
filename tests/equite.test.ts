import { describe, expect, it } from 'vitest';
import { NEUTRES } from '../src/donnees/reglages';
import { ANTENNES, CAMPS, LIEUX_BOSS, POINTS_COLIS, positionQg } from '../src/simulation/carte';
import { creePartie } from '../src/simulation/etat';
import { HERBES, LIEUX_FONTAINES, LIEUX_PLANTES, SCENES_MASCOTTE } from '../src/simulation/lieux';
import { mascotteTombee } from '../src/simulation/mascottes';
import { agitNeutres } from '../src/simulation/neutres';
import { CASES, bloque } from '../src/simulation/terrain';
import type { Vec } from '../src/simulation/types';

/** Cases où l'on peut marcher depuis le QG du siège 0. */
function accessibles(): Uint8Array {
  const vu = new Uint8Array(CASES * CASES);
  const q = positionQg(0);
  const file: [number, number][] = [[Math.floor(q.x / 2), Math.floor(q.y / 2) + 4]];
  while (file.length) {
    const [x, y] = file.pop()!;
    if (x < 0 || y < 0 || x >= CASES || y >= CASES || vu[y * CASES + x] || bloque(x * 2 + 1, y * 2 + 1))
      continue;
    vu[y * CASES + x] = 1;
    file.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return vu;
}

describe('carte équitable', () => {
  it('on peut aller à pied jusqu’à chaque lieu de la carte', () => {
    const vu = accessibles();
    const lieux: Vec[] = [
      ...LIEUX_PLANTES.map((p) => p.pos),
      ...CAMPS.map((c) => c.pos),
      ...LIEUX_FONTAINES,
      ...ANTENNES,
      ...POINTS_COLIS,
      ...HERBES.map((h) => h.pos),
      ...SCENES_MASCOTTE,
      ...LIEUX_BOSS,
    ];
    for (const p of lieux)
      expect(vu[Math.floor(p.y / 2) * CASES + Math.floor(p.x / 2)], JSON.stringify(p)).toBe(1);
  });

  it('le boss change de lieu et la mascotte de scène à chaque fois', () => {
    const etat = creePartie([
      { siege: 0, nom: 'A', heros: 'mat', ia: false },
      { siege: 2, nom: 'B', heros: 'bubu', ia: false },
    ]);
    const lieu = etat.lieuBoss;
    etat.boss = 0.01;
    agitNeutres(etat, 0.1);
    const boss = etat.unites.find((u) => u.genre === 'boss')!;
    expect(boss.pos).toEqual(LIEUX_BOSS[lieu]);
    expect(etat.lieuBoss).not.toBe(lieu);
    expect(etat.boss).toBe(NEUTRES.retourBoss);
    const scene = etat.mascotte.scene;
    mascotteTombee(etat, { ...boss, dernierCoup: -1 });
    expect(etat.mascotte.scene).not.toBe(scene);
  });
});
