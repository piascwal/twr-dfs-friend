/* Les troupes : des sentinelles de pierre animées par l'énergie de leur équipe (cristaux et yeux à sa
   couleur). Trois gabarits : la garde au bouclier, l'arcaniste au bâton, le colosse. */
import { BRONZE } from './armures';
import type { V3 } from './formes';
import { O, osMiroir, REPERES } from './os';
import { Sculpture } from './sculpture';

const PIERRE = 0x6f7889;
const SOMBRE = 0x3b4354;
const { EPAULE, COUDE, POIGNET, HANCHE, GENOU, CHEVILLE } = REPERES;

/** Le corps d'une sentinelle : blocs de pierre bronzés, tête casquée aux yeux de lumière. */
function sentinelle(g: number): Sculpture {
  const s = new Sculpture(osMiroir);
  const p = { matiere: 'pierre' as const, miroir: true };
  const m = { matiere: 'metal' as const, rigide: true };
  s.boule(O.bassin, [0, 0.95, 0], [0.2 * g, 0.16, 0.16], SOMBRE, { matiere: 'pierre' });
  s.boule(O.torse, [0, 1.27, 0], [0.3 * g, 0.27, 0.22], PIERRE, { matiere: 'pierre', fond: 0.05 });
  s.bloc(O.torse, [0, 1.33, 0.13], [0.2 * g, 0.17, 0.12], 0.05, 0x8d97a8, { matiere: 'metal' });
  s.cristal(O.torse, [0, 1.33, 0.27], [0.075, 0.12, 0.05], 'equipe');
  s.anneau(O.bassin, [0, 1.02, 0], 0.2 * g, 0.035, BRONZE, { ...m, plat: 0.02 });
  s.boule(O.brasG, [EPAULE[0] + 0.07 * g, EPAULE[1] + 0.03, 0], [0.18 * g, 0.16 * g, 0.18 * g], 0x8d97a8, {
    ...m,
    miroir: true,
  });
  s.anneau(O.brasG, [EPAULE[0] + 0.09 * g, EPAULE[1] - 0.03, 0], 0.165 * g, 0.026, BRONZE, {
    ...m,
    miroir: true,
    rot: [0, 0, -0.5],
  });
  s.membre(O.brasG, EPAULE, COUDE, 0.09 * g, 0.075 * g, SOMBRE, p);
  s.membre(O.avantG, COUDE, POIGNET, 0.1 * g, 0.12 * g, PIERRE, p);
  s.boule(O.mainG, [0.625, 0.785, 0.085], 0.1 * g, SOMBRE, p);
  s.membre(O.cuisseG, HANCHE, GENOU, 0.12 * g, 0.09 * g, SOMBRE, p);
  s.membre(O.molletG, GENOU, CHEVILLE, 0.1 * g, 0.13 * g, PIERRE, p);
  s.boule(O.molletG, [0.168, 0.07, 0.05], [0.12 * g, 0.075, 0.17], SOMBRE, p);
  s.boule(O.molletG, [GENOU[0], GENOU[1], 0.09], 0.065 * g, BRONZE, { ...m, miroir: true });
  s.boule(O.tete, [0, 1.71, 0.02], [0.17, 0.19, 0.18], 0x8d97a8, m);
  s.bloc(O.tete, [0, 1.71, 0.17], [0.115, 0.03, 0.06], 0.02, 0x14161e, { mode: 'peint' });
  s.boule(O.tete, [0.055, 1.71, 0.185], [0.036, 0.022, 0.03], 'equipe', {
    miroir: true,
    matiere: 'lueur',
    rigide: true,
  });
  s.bloc(O.tete, [0, 1.88, -0.03], [0.02, 0.09, 0.17], 0.02, BRONZE, { matiere: 'metal' });
  return s;
}

export function garde(): Sculpture {
  const s = sentinelle(1);
  s.bloc(O.bassin, [0, 0.76, 0.16], [0.1, 0.2, 0.02], 0.015, 'equipe');
  s.disque(O.avantG, [0.72, 0.99, 0.16], 0.34, 0.34, 0.035, 'equipe', {
    rot: [0, 0, 1.1],
    rigide: true,
    matiere: 'laque',
  });
  s.anneau(O.avantG, [0.72, 0.99, 0.16], 0.34, 0.04, BRONZE, {
    rot: [0, 0, 1.1],
    rigide: true,
    matiere: 'metal',
  });
  s.boule(O.avantG, [0.76, 1.0, 0.16], 0.09, BRONZE, { rigide: true, matiere: 'metal' });
  s.membre(O.mainD, [-0.62, 0.78, -0.2], [-0.62, 0.78, 0.55], 0.036, 0.036, 0x3b2b22, { rigide: true });
  s.bloc(O.mainD, [-0.62, 0.78, 0.7], [0.13, 0.13, 0.17], 0.04, 0x8d97a8, { matiere: 'metal' });
  s.cristal(O.mainD, [-0.62, 0.78, 0.95], [0.08, 0.08, 0.16], 'equipe');
  return s;
}

export function arcaniste(): Sculpture {
  const s = sentinelle(0.86);
  const bas = 0.18;
  s.disque(O.bassin, [0, (1.0 + bas) / 2, 0], 0.36, 0.18, (1.0 - bas) / 2, SOMBRE, {
    sans: { c: [0, bas - 0.05, 0], r: [0.32, 0.2, 0.32] },
  });
  s.disque(O.bassin, [0, 0.24, 0], 0.375, 0.355, 0.045, 'equipe');
  s.boule(O.tete, [0, 1.76, -0.045], [0.225, 0.245, 0.225], 'equipe', {
    sans: { c: [0, 1.7, 0.2], r: [0.14, 0.17, 0.16] },
  });
  s.membre(O.tete, [0, 1.9, -0.12], [0, 2.02, -0.32], 0.12, 0.02, 'equipe', { fond: 0.06 });
  s.membre(O.mainD, [-0.62, 0.1, 0.1], [-0.62, 1.55, 0.1], 0.032, 0.032, 0x3b2b22, { rigide: true });
  s.anneau(O.mainD, [-0.62, 1.78, 0.1], 0.2, 0.034, BRONZE, {
    rot: [1.57, 0, 0],
    rigide: true,
    matiere: 'metal',
  });
  s.cristal(O.mainD, [-0.62, 1.78, 0.1], [0.1, 0.18, 0.1], 'equipe');
  return s;
}

export function colosse(): Sculpture {
  const s = sentinelle(1.45);
  s.boule(O.mainG, [0.64, 0.74, 0.1], [0.21, 0.23, 0.21], 0x8d97a8, {
    miroir: true,
    rigide: true,
    matiere: 'metal',
  });
  s.anneau(O.avantG, [0.6, 0.93, 0.05], 0.17, 0.04, BRONZE, {
    miroir: true,
    rigide: true,
    rot: [0, 0, 0.5],
    matiere: 'metal',
  });
  s.boule(O.mainG, [0.64, 0.74, 0.27], [0.12, 0.12, 0.08], 'equipe', {
    miroir: true,
    rigide: true,
    matiere: 'lueur',
  });
  for (const [x, y, h] of [
    [0.0, 1.55, 0.34],
    [0.2, 1.47, 0.26],
    [0.1, 1.28, 0.22],
  ] as const)
    // prettier-ignore
    s.cristal(O.torse, [x, y, -0.27], [0.08, h, 0.08], 'equipe', { miroir: x > 0, rot: [-0.7, 0, -x * 1.6] });
  const cornes: V3[] = [[0.13, 1.82, 0], [0.27, 1.9, 0.04], [0.3, 2.04, 0.12]]; // prettier-ignore
  s.ruban(O.tete, cornes, 0.055, 0.012, BRONZE, { miroir: true, rigide: true, matiere: 'metal' });
  return s;
}
