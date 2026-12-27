import { describe, expect, it } from 'vitest';
import { allure, pivote, type Gestes } from '../src/monde/personnages/allure';

const calme: Gestes = { tour: 0, marche: null, frappe: null, touche: 99, aTerre: false };

describe('allure d’un héros en relief', () => {
  it('au repos, il ne bouge pas', () => {
    expect(allure(calme)).toEqual({ tour: 0, saut: 0, etirement: 1, penche: 0, eclair: 0 });
  });

  it('il se retourne en passant par la tranche, sans dépasser', () => {
    let tour = 0;
    const vus: number[] = [];
    for (let i = 0; i < 30; i++) vus.push((tour = pivote(tour, true, 1 / 60)));
    expect(vus.some((t) => Math.abs(Math.cos(t)) < 0.3)).toBe(true);
    expect(Math.max(...vus)).toBe(Math.PI);
    expect(tour).toBe(Math.PI);
    expect(pivote(tour, false, 1)).toBe(0);
  });

  it('il rebondit deux fois par cycle de marche', () => {
    const saut = (marche: number): number => allure({ ...calme, marche }).saut;
    expect(saut(0)).toBeCloseTo(0);
    expect(saut(0.5)).toBeCloseTo(0);
    expect(saut(0.25)).toBeGreaterThan(0.04);
    expect(saut(0.75)).toBeCloseTo(saut(0.25));
  });

  it('il se tasse avant de frapper, puis s’étire vers sa cible', () => {
    const a = (depuis: number) => allure({ ...calme, frappe: { depuis, force: 1 } });
    expect(a(0.07).etirement).toBeLessThan(0.95);
    expect(a(0.16).etirement).toBeGreaterThan(1.08);
    expect(a(0.16).penche).toBeGreaterThan(0.1);
    expect(a(1)).toEqual(allure(calme));
  });

  it('un coup le blanchit un instant ; à terre, il ne rebondit plus', () => {
    expect(allure({ ...calme, touche: 0 }).eclair).toBe(1);
    expect(allure({ ...calme, touche: 0.3 }).eclair).toBe(0);
    expect(allure({ ...calme, marche: 0.25, aTerre: true }).saut).toBe(0);
  });
});
