import { describe, expect, it } from 'vitest';
import { MASCOTTES, PLANTES } from '../src/donnees/reglages';
import { bonusJoueur } from '../src/simulation/bonus';
import { relie } from '../src/simulation/chemins';
import { SIEGES, distance, positionQg, positionsEmplacements } from '../src/simulation/carte';
import { creePartie, type JoueurPartie } from '../src/simulation/etat';
import { HERBES, LIEUX_PLANTES, MARES, SCENES_MASCOTTE, cachePour } from '../src/simulation/lieux';
import { pas } from '../src/simulation/partie';
import { SOL, bloque, solEn } from '../src/simulation/terrain';

const DEUX: JoueurPartie[] = [
  { siege: 0, nom: 'A', heros: 'mat', ia: false },
  { siege: 2, nom: 'B', heros: 'bubu', ia: false },
];

describe('entre les avenues', () => {
  it('les plantes, les herbes et la scène sont accessibles, les mares sont de l’eau entourée de marais', () => {
    for (const p of [...SCENES_MASCOTTE, ...LIEUX_PLANTES.map((x) => x.pos), ...HERBES.map((h) => h.pos)])
      expect(bloque(p.x, p.y)).toBe(false);
    for (const m of MARES) {
      expect(solEn(m.pos.x, m.pos.y)).toBe(SOL.mare);
      expect(solEn(m.pos.x + m.eau + 1, m.pos.y)).toBe(SOL.marais);
    }
  });

  it('rien ne déborde sur un emplacement à bâtir', () => {
    const emplacements = SIEGES.flatMap(positionsEmplacements);
    const lieux = [
      ...HERBES.map((h) => [h.pos, h.rayon] as const),
      ...LIEUX_PLANTES.map((p) => [p.pos, 1] as const),
    ];
    for (const [pos, rayon] of lieux)
      for (const e of emplacements) expect(distance(pos, e) - rayon).toBeGreaterThan(3);
  });

  it('la boutique vend un objet (payé en réputation) au héros près de son QG, pas ailleurs', () => {
    const etat = creePartie(DEUX);
    const j = etat.joueurs[0]!;
    const h = etat.heros.find((x) => x.siege === 0)!;
    j.stock.reputation = 1000;
    pas(etat, [{ type: 'achete', siege: 0, objet: 'gants' }], 0.05);
    expect(h.objets).toContain('gants');
    expect(j.stock.reputation).toBeLessThan(1000);
    h.pos = { x: 60, y: 30 };
    pas(etat, [{ type: 'achete', siege: 0, objet: 'casque' }], 0.05);
    expect(h.objets).not.toContain('casque');
    h.pos = positionQg(0);
    pas(etat, [{ type: 'vend', siege: 0, objet: 'gants' }], 0.05);
    expect(h.objets).toEqual([]);
  });
});

describe('mascottes, plantes et cachettes', () => {
  it('la mascotte arrive, et l’abattre donne un bonus définitif', () => {
    const etat = creePartie(DEUX);
    etat.mascotte.retour = 0.01;
    pas(etat, [], 0.05);
    const m = etat.unites.find((u) => u.genre === 'mascotte')!;
    expect(m).toBeDefined();
    m.pv = 0;
    m.dernierCoup = 2;
    pas(etat, [], 0.05);
    const b = etat.joueurs.find((j) => j.siege === 2)!;
    expect(b.mascottes[0]).toBe(1);
    expect(bonusJoueur(etat, b).recruesDegats).toBeCloseTo(MASCOTTES.bonus);
    expect(etat.mascotte.sorte).toBe(1);
  });

  it('le smoothie soigne puis repousse', () => {
    const etat = creePartie(DEUX);
    const plante = etat.plantes.find((p) => p.sorte === 'soin')!;
    const h = etat.heros[0]!;
    h.pv = 100;
    h.pos = { ...plante.pos };
    pas(etat, [], 0.05);
    expect(h.pv).toBeGreaterThan(100 + h.pvMax * PLANTES.soin * 0.9);
    expect(plante.repousse).toBeGreaterThan(0);
  });

  it('un héros dans les hautes herbes est caché, sauf pour qui y est aussi', () => {
    const etat = creePartie(DEUX);
    const [a, b] = etat.heros;
    a!.pos = { ...HERBES[0]!.pos };
    expect(cachePour(etat, a!, 2)).toBe(true);
    b!.pos = { x: HERBES[0]!.pos.x + 1, y: HERBES[0]!.pos.y };
    expect(cachePour(etat, a!, 2)).toBe(false);
  });
});

describe('cactus pétard', () => {
  it('ne fait jamais atterrir dans une poche fermée', () => {
    const etat = creePartie(DEUX);
    const cactus = etat.plantes.filter((p) => p.sorte === 'petard');
    const h = etat.heros[0]!;
    for (const c of cactus)
      for (let a = 0; a < 16; a++) {
        c.repousse = 0;
        h.regard = { x: Math.cos((a * Math.PI) / 8), y: Math.sin((a * Math.PI) / 8) };
        h.pos = { ...c.pos };
        pas(etat, [], 0.05);
        expect(relie(h.pos)).toBe(true);
      }
  });
});
