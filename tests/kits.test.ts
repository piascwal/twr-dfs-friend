import { describe, expect, it } from 'vitest';
import { imageAttaque, LISTE_HEROS, lisImageAttaque } from '../src/donnees/heros';
import { PAS } from '../src/donnees/reglages';
import { creePartie, creeUnite } from '../src/simulation/etat';
import { pas } from '../src/simulation/partie';
import type { Etat } from '../src/simulation/types';

/** Deux héros face à face, à `ecart` mètres l'un de l'autre, loin des QG et des tours. */
function duel(heros: string, ecart: number): Etat {
  const etat = creePartie([
    { siege: 0, nom: 'A', heros, ia: false },
    { siege: 1, nom: 'B', heros: 'jbg', ia: false },
  ]);
  const [a, b] = etat.heros;
  a!.pos = { x: 60, y: 60 };
  b!.pos = { x: 60 + ecart, y: 60 };
  etat.projectiles = [];
  etat.eclats = [];
  return etat;
}

describe('kits des héros', () => {
  it('chaque héros a une famille, une attaque de base et deux capacités', () => {
    expect(LISTE_HEROS).toHaveLength(14);
    for (const h of LISTE_HEROS) {
      expect(['melee', 'distance', 'soutien']).toContain(h.famille);
      expect(h.base.length).toBeGreaterThan(0);
      expect(h.capacites).toHaveLength(2);
    }
  });

  it("la référence d'image de planche se relit", () => {
    expect(lisImageAttaque(imageAttaque('mar-1', 2))).toEqual({ heros: 'mar-1', ligne: 2 });
    expect(lisImageAttaque('pj_beam')).toBeNull();
  });

  it('un héros à distance tire de loin avec sa planche', () => {
    const etat = duel('lolo', 6);
    pas(etat, [], PAS);
    expect(etat.projectiles.some((p) => p.image === 'lolo-attaques:0')).toBe(true);
  });

  it('un héros de mêlée frappe seulement au contact', () => {
    const loin = duel('mat', 6);
    pas(loin, [], PAS);
    expect(loin.eclats.some((e) => e.attaque?.heros === 'mat')).toBe(false);
    const pres = duel('mat', 1.5);
    pas(pres, [], PAS);
    expect(pres.eclats.some((e) => e.attaque?.heros === 'mat' && e.attaque.ligne === 0)).toBe(true);
  });

  it("le héros vise d'abord l'ennemi que le joueur a désigné, et l'oublie s'il s'éloigne trop", () => {
    const etat = duel('lolo', 7);
    const lui = etat.heros[1]!;
    const proche = creeUnite(etat, 1, 'melee', { x: 63, y: 60 });
    proche.chemin = [];
    pas(etat, [{ type: 'cible', siege: 0, id: lui.id }], PAS);
    expect(etat.projectiles.find((p) => p.image === 'lolo-attaques:0')?.cible).toBe(lui.id);
    lui.pos = { x: 100, y: 100 };
    pas(etat, [], PAS);
    expect(etat.heros[0]!.cible).toBeNull();
  });
});
